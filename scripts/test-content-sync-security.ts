import assert from "node:assert/strict";
import { prisma } from "@/lib/db";
import {
  applySyncedEnvelopeToDatabase,
  authorizeSyncActorOnDatabase,
  buildEnvelope,
  dispatchQueuedItemById,
  flushPendingContentSyncs,
  SyncConflictError,
  verifyEnvelopeChecksum,
} from "@/lib/content-sync";
import { POST as syncPostHandler } from "@/app/api/sync/content/route";

function patchMethod<T extends object, K extends keyof T>(
  obj: T,
  key: K,
  replacement: unknown
): () => void {
  const original = obj[key];
  Object.defineProperty(obj, key, {
    value: replacement,
    writable: true,
    configurable: true,
  });
  return () => {
    Object.defineProperty(obj, key, {
      value: original,
      writable: true,
      configurable: true,
    });
  };
}

async function runTests() {
  let passed = 0;

  // 1. V1 -> V2 -> V1 Idempotency & Checksum Regression
  {
    const actor = { username: "owner", role: "OWNER" as const };
    const t1 = "2026-12-29T10:00:00.000Z";
    const t2 = "2026-12-29T10:05:00.000Z";
    const t3 = "2026-12-29T10:10:00.000Z";

    const v1 = buildEnvelope({
      entityType: "QUESTION",
      entityId: "q-revert-1",
      actor,
      title: "Revert Test",
      sourceUpdatedAt: t1,
      data: { id: "q-revert-1", questionEn: "State V1" },
    });
    const v1Retry = buildEnvelope({
      entityType: "QUESTION",
      entityId: "q-revert-1",
      actor,
      title: "Revert Test",
      sourceUpdatedAt: t1,
      data: { id: "q-revert-1", questionEn: "State V1" },
    });
    const v2 = buildEnvelope({
      entityType: "QUESTION",
      entityId: "q-revert-1",
      actor,
      title: "Revert Test",
      sourceUpdatedAt: t2,
      data: { id: "q-revert-1", questionEn: "State V2" },
    });
    const v1Reverted = buildEnvelope({
      entityType: "QUESTION",
      entityId: "q-revert-1",
      actor,
      title: "Revert Test",
      sourceUpdatedAt: t3,
      data: { id: "q-revert-1", questionEn: "State V1" },
    });

    assert.equal(v1.idempotencyKey, v1Retry.idempotencyKey);
    assert.notEqual(v1.idempotencyKey, v2.idempotencyKey);
    assert.notEqual(v1Reverted.idempotencyKey, v1.idempotencyKey);
    assert.notEqual(v1Reverted.idempotencyKey, v2.idempotencyKey);
    assert.equal(verifyEnvelopeChecksum(v1), true);
    assert.equal(verifyEnvelopeChecksum(v1Reverted), true);
    passed += 1;
  }

  // 2. Production Freshness Protection (QUESTION, SETTINGS singleton, EXAM bundled questions)
  {
    const actor = { username: "owner", role: "OWNER" as const };
    let questionUpdated = false;
    let settingsUpdated = false;
    const updatedBundledQuestionIds: string[] = [];

    const mockTx = {
      contentSyncItem: {
        findUnique: async () => null,
        upsert: async () => ({ id: "csi-1" }),
        create: async () => ({ id: "csi-1" }),
        update: async () => ({ id: "csi-1" }),
      },
      question: {
        findUnique: async ({ where }: { where: { id: string } }) => {
          if (where.id === "q-existing-newer") {
            return { id: where.id, updatedAt: new Date("2026-12-29T12:00:00.000Z") };
          }
          if (where.id === "q-bundle-older") {
            return { id: where.id, updatedAt: new Date("2026-12-29T11:30:00.000Z") };
          }
          if (where.id === "q-bundle-newer") {
            return { id: where.id, updatedAt: new Date("2026-12-29T11:00:00.000Z") };
          }
          return null;
        },
        update: async ({ where }: { where: { id: string } }) => {
          questionUpdated = true;
          updatedBundledQuestionIds.push(where.id);
          return { id: where.id };
        },
        create: async ({ data }: { data: { id: string } }) => ({ id: data.id }),
      },
      exam: {
        findUnique: async () => ({
          id: "exam-1",
          updatedAt: new Date("2026-12-29T11:00:00.000Z"),
          isPublished: false,
        }),
        update: async () => ({ id: "exam-1" }),
        create: async () => ({ id: "exam-1" }),
      },
      examQuestion: {
        deleteMany: async () => ({ count: 0 }),
      },
      siteSetting: {
        findUnique: async () => ({
          id: "default",
          updatedAt: new Date("2026-12-29T12:00:00.000Z"),
        }),
        update: async () => {
          settingsUpdated = true;
          return { id: "default" };
        },
        create: async () => ({ id: "default" }),
      },
      userAccount: {
        updateMany: async () => ({ count: 0 }),
      },
    };

    const restores = [
      patchMethod(prisma, "$transaction", async (cb: (tx: typeof mockTx) => Promise<unknown>) =>
        cb(mockTx)
      ),
      patchMethod(prisma.siteSetting, "upsert", async () => ({
        id: "default",
        catalogVersion: 2,
      })),
    ];

    try {
      const validQData = {
        id: "q-existing-newer",
        subject: "MATH",
        topic: "Algebra",
        difficulty: "LEVEL_1",
        examTrack: "FOUNDATION_6_9",
        questionEn: "2+2?",
        questionHi: "2+2?",
        optionsEn: JSON.stringify(["1", "2", "3", "4"]),
        optionsHi: JSON.stringify(["1", "2", "3", "4"]),
        correctOption: 3,
        explanationEn: "",
        explanationHi: "",
        explanationImage: null,
        isActive: true,
      };

      // Older sourceUpdatedAt must fail with SyncConflictError
      await assert.rejects(
        () =>
          applySyncedEnvelopeToDatabase(
            buildEnvelope({
              entityType: "QUESTION",
              entityId: "q-existing-newer",
              actor,
              title: "Older Q",
              sourceUpdatedAt: "2026-12-29T11:59:00.000Z",
              data: validQData,
            })
          ),
        SyncConflictError
      );

      // Equal sourceUpdatedAt must also fail with SyncConflictError
      await assert.rejects(
        () =>
          applySyncedEnvelopeToDatabase(
            buildEnvelope({
              entityType: "QUESTION",
              entityId: "q-existing-newer",
              actor,
              title: "Equal Q",
              sourceUpdatedAt: "2026-12-29T12:00:00.000Z",
              data: validQData,
            })
          ),
        SyncConflictError
      );

      // Missing sourceUpdatedAt must fail with SyncConflictError
      await assert.rejects(
        () =>
          applySyncedEnvelopeToDatabase(
            buildEnvelope({
              entityType: "QUESTION",
              entityId: "q-existing-newer",
              actor,
              title: "No Timestamp Q",
              sourceUpdatedAt: null,
              data: validQData,
            })
          ),
        SyncConflictError
      );

      assert.equal(questionUpdated, false);

      // Strictly newer QUESTION succeeds
      const newerRes = await applySyncedEnvelopeToDatabase(
        buildEnvelope({
          entityType: "QUESTION",
          entityId: "q-existing-newer",
          actor,
          title: "Newer Q",
          sourceUpdatedAt: "2026-12-29T12:05:00.000Z",
          data: validQData,
        })
      );
      assert.equal(newerRes.ok, true);
      assert.equal(questionUpdated, true);

      // SETTINGS singleton conflict when equal/older
      await assert.rejects(
        () =>
          applySyncedEnvelopeToDatabase(
            buildEnvelope({
              entityType: "SETTINGS",
              entityId: "default",
              actor,
              title: "Settings",
              sourceUpdatedAt: "2026-12-29T12:00:00.000Z",
              data: { id: "default", cadetName: "Older" },
            })
          ),
        SyncConflictError
      );
      assert.equal(settingsUpdated, false);

      // EXAM bundled question freshness: older bundled question preserved, newer updated
      updatedBundledQuestionIds.length = 0;
      const examRes = await applySyncedEnvelopeToDatabase(
        buildEnvelope({
          entityType: "EXAM",
          entityId: "exam-1",
          actor,
          title: "Exam Freshness",
          sourceUpdatedAt: "2026-12-29T12:00:00.000Z",
          data: {
            exam: {
              id: "exam-1",
              titleEn: "Exam Freshness",
              titleHi: "Exam Freshness",
              type: "DAILY",
              examTrack: "FOUNDATION_6_9",
              difficulty: "PROGRESSIVE",
              durationMinutes: 20,
              marksPerCorrect: 1,
              negativeMarks: 0,
              isPublished: false,
            },
            questions: [
              {
                id: "eq-1",
                sectionName: "MATH",
                orderIndex: 0,
                question: {
                  ...validQData,
                  id: "q-bundle-older",
                  updatedAt: "2026-12-29T11:20:00.000Z",
                },
              },
              {
                id: "eq-2",
                sectionName: "MATH",
                orderIndex: 1,
                question: {
                  ...validQData,
                  id: "q-bundle-newer",
                  updatedAt: "2026-12-29T11:45:00.000Z",
                },
              },
            ],
          },
        })
      );
      assert.equal(examRes.ok, true);
      assert.deepEqual(updatedBundledQuestionIds, ["q-bundle-newer"]);
    } finally {
      for (const restore of restores) restore();
    }
    passed += 1;
  }

  // 3. Atomic Claim & P2002 Race Deduplication
  {
    const restores = [
      patchMethod(prisma.contentSyncItem, "updateMany", async () => ({ count: 0 })),
      patchMethod(prisma.contentSyncItem, "findUnique", async () => ({
        id: "queue-1",
        status: "SYNCING",
        lastError: null,
      })),
    ];
    try {
      const claimRes = await dispatchQueuedItemById("queue-1");
      assert.equal(claimRes.status, "SYNCING");
    } finally {
      for (const restore of restores) restore();
    }

    const p2002Err = Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
    const p2002Restores = [
      patchMethod(prisma, "$transaction", async () => {
        throw p2002Err;
      }),
      patchMethod(prisma.contentSyncItem, "findUnique", async () => ({
        status: "SYNCED",
      })),
    ];
    try {
      const env = buildEnvelope({
        entityType: "QUESTION",
        entityId: "q-race",
        actor: { username: "owner", role: "OWNER" },
        title: "Race Q",
        sourceUpdatedAt: "2026-12-29T12:00:00.000Z",
        data: { id: "q-race" },
      });
      const res = await applySyncedEnvelopeToDatabase(env);
      assert.equal(res.ok, true);
      assert.equal(res.deduplicated, true);
    } finally {
      for (const restore of p2002Restores) restore();
    }
    passed += 1;
  }

  // 4. Stale SYNCING Recovery Preserves Existing lastError
  {
    const updateCalls: Array<{ where: unknown; data: Record<string, unknown> }> = [];
    const prevProdUrl = process.env.PRODUCTION_SYNC_URL;
    const prevDisable = process.env.DISABLE_AUTO_SYNC;
    process.env.PRODUCTION_SYNC_URL = "https://iaf-prep.vercel.app";
    delete process.env.DISABLE_AUTO_SYNC;

    const restores = [
      patchMethod(prisma.contentSyncItem, "updateMany", async (arg: { where: unknown; data: Record<string, unknown> }) => {
        updateCalls.push(arg);
        return { count: 0 };
      }),
      patchMethod(prisma.contentSyncItem, "findMany", async () => []),
    ];

    try {
      await flushPendingContentSyncs({ ignoreBackoff: true });
      assert.equal(updateCalls.length, 2);
      const nonNullCall = updateCalls.find(
        (c) => (c.where as { lastError?: unknown }).lastError !== null
      );
      const nullCall = updateCalls.find(
        (c) => (c.where as { lastError?: unknown }).lastError === null
      );
      assert.ok(nonNullCall);
      assert.ok(nullCall);
      assert.equal("lastError" in nonNullCall.data, false);
      assert.equal(
        nullCall.data.lastError,
        "Recovered stale SYNCING state for retry."
      );
    } finally {
      for (const restore of restores) restore();
      if (prevProdUrl !== undefined) process.env.PRODUCTION_SYNC_URL = prevProdUrl;
      else delete process.env.PRODUCTION_SYNC_URL;
      if (prevDisable !== undefined) process.env.DISABLE_AUTO_SYNC = prevDisable;
    }
    passed += 1;
  }

  // 5. Mentor Create / Edit / Publish Authorization Separation
  {
    let currentPerms = {
      canCreateExams: false,
      canEditExams: true,
      canPublishExams: false,
      canManageQuestions: true,
    };
    let existingExamRow: { id: string; isPublished: boolean } | null = null;
    let requireOwnerApprovalToPublish = false;

    const restores = [
      patchMethod(prisma.userAccount, "findFirst", async () => ({
        id: "mentor-1",
        username: "mentor",
        role: "MENTOR",
        isActive: true,
        mentorPermission: currentPerms,
      })),
      patchMethod(prisma.securitySetting, "findUnique", async () => ({
        id: "default",
        allowMentorExamCreation: true,
        requireOwnerApprovalToPublish,
      })),
      patchMethod(prisma.exam, "findUnique", async () => existingExamRow),
    ];

    try {
      const mentorActor = { username: "mentor", role: "MENTOR" as const };
      const examEnv = buildEnvelope({
        entityType: "EXAM",
        entityId: "exam-mentor-1",
        actor: mentorActor,
        title: "Mentor Exam",
        sourceUpdatedAt: "2026-12-29T12:00:00.000Z",
        data: { exam: { id: "exam-mentor-1", isPublished: true } },
      });

      // Creating without canCreateExams -> 403
      existingExamRow = null;
      currentPerms = {
        canCreateExams: false,
        canEditExams: true,
        canPublishExams: false,
        canManageQuestions: true,
      };
      const createDenied = await authorizeSyncActorOnDatabase(examEnv);
      assert.equal(createDenied.ok, false);

      // Editing existing with canEditExams: true -> allowed (publish blocked independently)
      existingExamRow = { id: "exam-mentor-1", isPublished: false };
      const editAllowed = await authorizeSyncActorOnDatabase(examEnv);
      assert.equal(editAllowed.ok, true);
      if (editAllowed.ok) {
        assert.equal(editAllowed.canEditExamContent, true);
        assert.equal(editAllowed.canPublishExams, false);
      }

      // Editing existing without canEditExams and without canPublishExams -> 403
      currentPerms = {
        canCreateExams: true,
        canEditExams: false,
        canPublishExams: false,
        canManageQuestions: true,
      };
      const editDenied = await authorizeSyncActorOnDatabase(examEnv);
      assert.equal(editDenied.ok, false);

      // Publish-only toggle without canEditExams -> allowed only if canPublishExams & !requireOwnerApprovalToPublish
      currentPerms = {
        canCreateExams: false,
        canEditExams: false,
        canPublishExams: true,
        canManageQuestions: false,
      };
      requireOwnerApprovalToPublish = false;
      const pubToggleAllowed = await authorizeSyncActorOnDatabase(examEnv);
      assert.equal(pubToggleAllowed.ok, true);
      if (pubToggleAllowed.ok) {
        assert.equal(pubToggleAllowed.canEditExamContent, false);
        assert.equal(pubToggleAllowed.canPublishExams, true);
      }

      requireOwnerApprovalToPublish = true;
      const pubBlockedBySecurity = await authorizeSyncActorOnDatabase(examEnv);
      assert.equal(pubBlockedBySecurity.ok, false);

      // Verify publish-only context preserves exam body & questions while updating isPublished
      let capturedExamUpdateData: Record<string, unknown> | null = null;
      let examQuestionsDeleted = false;
      const mockPublishTx = {
        contentSyncItem: {
          findUnique: async () => null,
          create: async () => ({ id: "csi-pub" }),
          update: async () => ({ id: "csi-pub" }),
        },
        securitySetting: {
          findUnique: async () => ({
            id: "default",
            allowMentorExamCreation: true,
            requireOwnerApprovalToPublish: false,
          }),
        },
        userAccount: {
          findFirst: async () => ({
            id: "mentor-1",
            username: "mentor",
            role: "MENTOR",
            isActive: true,
            mentorPermission: {
              canCreateExams: false,
              canEditExams: false,
              canPublishExams: true,
              canManageQuestions: false,
            },
          }),
        },
        question: {
          findUnique: async () => ({
            id: "q-pub-1",
            updatedAt: new Date("2026-12-29T10:00:00.000Z"),
          }),
          update: async () => {
            throw new Error("Question update should not run without canEditExamContent");
          },
          create: async () => {
            throw new Error("Question create should not run");
          },
        },
        exam: {
          findUnique: async () => ({
            id: "exam-mentor-1",
            updatedAt: new Date("2026-12-29T11:00:00.000Z"),
            isPublished: false,
          }),
          update: async ({ data }: { data: Record<string, unknown> }) => {
            capturedExamUpdateData = data;
            return { id: "exam-mentor-1" };
          },
        },
        examQuestion: {
          deleteMany: async () => {
            examQuestionsDeleted = true;
            return { count: 0 };
          },
        },
      };
      const restoreTx = patchMethod(
        prisma,
        "$transaction",
        async (cb: (tx: typeof mockPublishTx) => Promise<unknown>) => cb(mockPublishTx)
      );
      const restoreSite = patchMethod(prisma.siteSetting, "upsert", async () => ({
        id: "default",
        catalogVersion: 3,
      }));
      try {
        const pubOnlyEnv = buildEnvelope({
          entityType: "EXAM",
          entityId: "exam-mentor-1",
          actor: mentorActor,
          title: "Mentor Publish",
          sourceUpdatedAt: "2026-12-29T12:00:00.000Z",
          data: {
            exam: {
              id: "exam-mentor-1",
              titleEn: "Mentor Publish",
              titleHi: "Mentor Publish",
              type: "DAILY",
              examTrack: "FOUNDATION_6_9",
              difficulty: "PROGRESSIVE",
              durationMinutes: 20,
              marksPerCorrect: 1,
              negativeMarks: 0,
              isPublished: true,
            },
            questions: [
              {
                id: "eq-p1",
                sectionName: "MATH",
                orderIndex: 0,
                question: {
                  id: "q-pub-1",
                  subject: "MATH",
                  topic: "T",
                  questionEn: "Q?",
                  questionHi: "Q?",
                  optionsEn: JSON.stringify(["A", "B", "C", "D"]),
                  optionsHi: JSON.stringify(["A", "B", "C", "D"]),
                  correctOption: 0,
                  updatedAt: "2026-12-29T12:00:00.000Z",
                },
              },
            ],
          },
        });
        await applySyncedEnvelopeToDatabase(pubOnlyEnv, {
          effectiveRole: "MENTOR",
          canEditExamContent: false,
          canPublishExams: true,
        });
        assert.equal(examQuestionsDeleted, false);
        assert.deepEqual(capturedExamUpdateData, { isPublished: true });
      } finally {
        restoreTx();
        restoreSite();
      }
    } finally {
      for (const restore of restores) restore();
    }
    passed += 1;
  }

  // 6. HMAC Authentication Hardening (Reject Incomplete/Unconfigured Headers)
  {
    const prevSecret = process.env.CONTENT_SYNC_SECRET;
    delete process.env.CONTENT_SYNC_SECRET;

    try {
      const reqUnconfigured = new Request("https://iaf-prep.vercel.app/api/sync/content", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-iaf-sync-signature": "deadbeef",
        },
        body: "{}",
      });
      const res1 = await syncPostHandler(reqUnconfigured);
      assert.equal(res1.status, 401);

      process.env.CONTENT_SYNC_SECRET = "test-sync-secret-32-chars-minimum";
      const reqMissingTs = new Request("https://iaf-prep.vercel.app/api/sync/content", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-iaf-sync-signature": "deadbeef",
        },
        body: "{}",
      });
      const res2 = await syncPostHandler(reqMissingTs);
      assert.equal(res2.status, 401);

      const reqMissingSig = new Request("https://iaf-prep.vercel.app/api/sync/content", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-iaf-sync-timestamp": String(Date.now()),
        },
        body: "{}",
      });
      const res3 = await syncPostHandler(reqMissingSig);
      assert.equal(res3.status, 401);
    } finally {
      if (prevSecret !== undefined) process.env.CONTENT_SYNC_SECRET = prevSecret;
      else delete process.env.CONTENT_SYNC_SECRET;
    }
    passed += 1;
  }

  console.log(`All ${passed} Auto Sync security regression suites passed.`);
}

void runTests().catch((err) => {
  console.error("Test failure:", err);
  process.exitCode = 1;
});
