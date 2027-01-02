import assert from "node:assert/strict";
import { GET as healthGetHandler } from "@/app/api/health/route";
import {
  pauseAttemptForSession,
  startExamAttemptForSession,
  submitAttemptForSession,
} from "@/lib/attempt-service";
import type { VerifiedSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  probeBackendConnectivity,
  startOnlineExamAttempt,
} from "@/lib/exam-start-client";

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

function make60ExamQuestions() {
  return Array.from({ length: 60 }, (_, idx) => ({
    questionId: `q-${idx + 1}`,
    sectionName: idx % 2 === 0 ? "MATH" : "SCIENCE",
    orderIndex: idx,
    question: {
      id: `q-${idx + 1}`,
      subject: idx % 2 === 0 ? "MATH" : "SCIENCE",
      correctOption: 0,
    },
  }));
}

const CADET_SESSION: VerifiedSession = {
  userId: "cadet-primary",
  role: "CADET",
  username: "cadet",
  displayName: "Cadet",
};

async function runTests() {
  let passed = 0;

  // Scenario 1: Normal internet + healthy backend (probeBackendConnectivity -> ONLINE; local + live /api/health)
  {
    const restoreHealthDb = patchMethod(prisma, "$queryRaw", async () => [{ 1: 1 }]);
    try {
      const localHealth = await healthGetHandler();
      assert.equal(localHealth.status, 200);
      const json = (await localHealth.json()) as { ok: boolean; database: string };
      assert.equal(json.ok, true);
      assert.equal(json.database, "connected");
    } finally {
      restoreHealthDb();
    }

    const probeOk = await probeBackendConnectivity({
      retryDelayMs: 0,
      browserOnLine: true,
      fetchImpl: async () =>
        new Response(JSON.stringify({ ok: true, database: "connected" }), {
          status: 200,
        }),
    });
    assert.deepEqual(probeOk, { state: "ONLINE", httpStatus: 200 });

    const liveRes = await fetch("https://iaf-prep.vercel.app/api/health", {
      cache: "no-store",
    });
    assert.equal(liveRes.status, 200);
    const liveJson = (await liveRes.json()) as { ok: boolean; database: string };
    assert.equal(liveJson.ok, true);
    assert.equal(liveJson.database, "connected");
    passed += 1;
  }

  // Scenario 2: Temporary /api/health timeout (retried -> ONLINE, or persistent timeout -> TRANSIENT, never OFFLINE)
  {
    let calls = 0;
    const recoveredProbe = await probeBackendConnectivity({
      retryDelayMs: 0,
      maxAttempts: 2,
      browserOnLine: true,
      fetchImpl: async () => {
        calls += 1;
        if (calls === 1) {
          throw new DOMException("The operation was aborted.", "AbortError");
        }
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      },
    });
    assert.equal(calls, 2);
    assert.deepEqual(recoveredProbe, { state: "ONLINE", httpStatus: 200 });

    const persistentTimeoutProbe = await probeBackendConnectivity({
      retryDelayMs: 0,
      maxAttempts: 2,
      browserOnLine: true,
      fetchImpl: async () => {
        throw new DOMException("The operation was aborted.", "AbortError");
      },
    });
    assert.equal(persistentTimeoutProbe.state, "TRANSIENT");

    const clientTimeoutStart = await startOnlineExamAttempt({
      examId: "exam-1",
      preferredLang: "en",
      retryDelayMs: 0,
      browserOnLine: true,
      fetchImpl: async () => {
        throw new DOMException("Aborted", "AbortError");
      },
    });
    assert.equal(clientTimeoutStart.ok, false);
    if (!clientTimeoutStart.ok) {
      assert.equal(clientTimeoutStart.connectivity, "TRANSIENT");
      assert.equal(clientTimeoutStart.kind, "TRANSIENT");
      assert.doesNotMatch(
        clientTimeoutStart.message,
        /Internet connection required/i
      );
    }
    passed += 1;
  }

  // Scenario 3: Backend HTTP 500 (probe -> TRANSIENT; transient 500 retries once; persistent 500 -> SERVER, not OFFLINE)
  {
    const probe500 = await probeBackendConnectivity({
      retryDelayMs: 0,
      browserOnLine: true,
      fetchImpl: async () =>
        new Response(JSON.stringify({ ok: false, database: "error" }), {
          status: 503,
        }),
    });
    assert.equal(probe500.state, "TRANSIENT");
    assert.equal(probe500.httpStatus, 503);

    let start500Calls = 0;
    const recoveredAfter500 = await startOnlineExamAttempt({
      examId: "exam-1",
      preferredLang: "en",
      retryDelayMs: 0,
      fetchImpl: async () => {
        start500Calls += 1;
        if (start500Calls === 1) {
          return new Response("500 Internal Server Error", {
            status: 500,
            headers: { "Content-Type": "text/html" },
          });
        }
        return new Response(
          JSON.stringify({ attemptId: "att-recovered-1", resumed: false }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      },
    });
    assert.equal(start500Calls, 2);
    assert.deepEqual(recoveredAfter500, {
      ok: true,
      connectivity: "ONLINE",
      attemptId: "att-recovered-1",
      resumed: false,
    });

    const persistentHtml500 = await startOnlineExamAttempt({
      examId: "exam-1",
      preferredLang: "en",
      retryDelayMs: 0,
      fetchImpl: async () =>
        new Response("<!DOCTYPE html><html><body>500 Internal Server Error</body></html>", {
          status: 500,
          headers: { "Content-Type": "text/html" },
        }),
    });
    assert.equal(persistentHtml500.ok, false);
    if (!persistentHtml500.ok) {
      assert.equal(persistentHtml500.kind, "SERVER");
      assert.equal(persistentHtml500.connectivity, "TRANSIENT");
      assert.doesNotMatch(persistentHtml500.message, /Internet connection required/i);
    }

    const persistentJson500 = await startOnlineExamAttempt({
      examId: "exam-1",
      preferredLang: "hi",
      retryDelayMs: 0,
      fetchImpl: async () =>
        new Response(JSON.stringify({ error: "Database connection timeout" }), {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }),
    });
    assert.equal(persistentJson500.ok, false);
    if (!persistentJson500.ok) {
      assert.equal(persistentJson500.kind, "SERVER");
      assert.equal(persistentJson500.message, "Database connection timeout");
    }
    passed += 1;
  }

  // Scenario 4: Authentication failure (401 / 403 -> AUTH without retries, plus live 401 probe)
  {
    let authAttempts = 0;
    const clientAuth401 = await startOnlineExamAttempt({
      examId: "exam-1",
      preferredLang: "en",
      retryDelayMs: 0,
      fetchImpl: async () => {
        authAttempts += 1;
        return new Response(JSON.stringify({ error: "Authentication required" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      },
    });
    assert.equal(authAttempts, 1);
    assert.equal(clientAuth401.ok, false);
    if (!clientAuth401.ok) {
      assert.equal(clientAuth401.kind, "AUTH");
      assert.equal(clientAuth401.connectivity, "ONLINE");
      assert.equal(clientAuth401.redirectToLogin, true);
      assert.doesNotMatch(clientAuth401.message, /Internet connection required/i);
    }

    const clientAuth403 = await startOnlineExamAttempt({
      examId: "exam-1",
      preferredLang: "en",
      retryDelayMs: 0,
      fetchImpl: async () =>
        new Response(
          JSON.stringify({ error: "Forbidden: Mentor exam taking is disabled by Owner." }),
          { status: 403, headers: { "Content-Type": "application/json" } }
        ),
    });
    assert.equal(clientAuth403.ok, false);
    if (!clientAuth403.ok) {
      assert.equal(clientAuth403.kind, "AUTH");
      assert.match(clientAuth403.message, /Forbidden/i);
    }

    const liveUnauthStart = await fetch("https://iaf-prep.vercel.app/api/attempts/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ examId: "nonexistent" }),
    });
    assert.equal(liveUnauthStart.status, 401);
    passed += 1;
  }

  // Scenario 5: Genuine browser offline condition (OFFLINE in EN & HI; does not start exam)
  {
    const offlineProbe = await probeBackendConnectivity({
      retryDelayMs: 0,
      browserOnLine: false,
      fetchImpl: async () => {
        throw new TypeError("Failed to fetch");
      },
    });
    assert.equal(offlineProbe.state, "OFFLINE");

    const genuineOfflineEn = await startOnlineExamAttempt({
      examId: "exam-1",
      preferredLang: "en",
      retryDelayMs: 0,
      browserOnLine: false,
      fetchImpl: async () => {
        throw new TypeError("Failed to fetch");
      },
    });
    assert.equal(genuineOfflineEn.ok, false);
    if (!genuineOfflineEn.ok) {
      assert.equal(genuineOfflineEn.kind, "OFFLINE");
      assert.equal(genuineOfflineEn.connectivity, "OFFLINE");
      assert.equal(
        genuineOfflineEn.message,
        "Internet connection required for Online Examination."
      );
    }

    const genuineOfflineHi = await startOnlineExamAttempt({
      examId: "exam-1",
      preferredLang: "hi",
      retryDelayMs: 0,
      browserOnLine: false,
      fetchImpl: async () => {
        throw new TypeError("Failed to fetch");
      },
    });
    assert.equal(genuineOfflineHi.ok, false);
    if (!genuineOfflineHi.ok) {
      assert.equal(genuineOfflineHi.kind, "OFFLINE");
      assert.match(genuineOfflineHi.message, /इंटरनेट कनेक्शन आवश्यक है/);
    }
    passed += 1;
  }

  // Scenario 6: Cadet starts an examination (bulk expired finalization + retry idempotency avoids duplicates)
  {
    const exam60 = make60ExamQuestions();
    let updateManyCalls = 0;
    let attemptCreateCalls = 0;
    let latestAttemptRow: {
      id: string;
      status: string;
      isPaused: boolean;
      clientRequestId: string | null;
      startedAt: Date;
      expiresAt: Date;
      currentQuestionIndex: number;
      remainingSeconds: number;
      answers: Array<{ questionId: string; selectedOption: number | null }>;
    } = {
      id: "att-expired-old",
      status: "IN_PROGRESS",
      isPaused: false,
      clientRequestId: null,
      startedAt: new Date(Date.now() - 4_000_000),
      expiresAt: new Date(Date.now() - 60_000),
      currentQuestionIndex: 5,
      remainingSeconds: 100,
      answers: [
        { questionId: "q-1", selectedOption: 0 },
        { questionId: "q-2", selectedOption: 1 },
      ],
    };

    const restores = [
      patchMethod(prisma.exam, "findUnique", async () => ({
        id: "exam-sunday-60",
        isPublished: true,
        durationMinutes: 60,
        marksPerCorrect: 1,
        negativeMarks: 0,
        questions: exam60,
      })),
      patchMethod(prisma.testAttempt, "findUnique", async ({ where }: { where: { userId_examId_clientRequestId?: { userId: string; examId: string; clientRequestId: string } } }) => {
        if (
          where.userId_examId_clientRequestId &&
          latestAttemptRow.clientRequestId === where.userId_examId_clientRequestId.clientRequestId &&
          latestAttemptRow.id !== "att-expired-old"
        ) {
          return latestAttemptRow;
        }
        return null;
      }),
      patchMethod(prisma.testAttempt, "findFirst", async () => latestAttemptRow),
      patchMethod(prisma, "$transaction", async (fn: unknown, opts?: unknown) => {
        assert.deepEqual(opts, { maxWait: 5000, timeout: 15000 });
        if (typeof fn === "function") {
          return fn({
            attemptAnswer: {
              updateMany: async () => {
                updateManyCalls += 1;
                return { count: 1 };
              },
            },
            testAttempt: {
              updateMany: async () => ({ count: 1 }),
            },
          });
        }
        return [];
      }),
      patchMethod(prisma.siteSetting, "findUnique", async () => ({
        id: "default",
        cadetName: "Cadet Arjun",
        defaultLanguage: "en",
      })),
      patchMethod(prisma.testAttempt, "create", async ({ data }: { data: { clientRequestId?: string | null } }) => {
        attemptCreateCalls += 1;
        const createdId = `att-created-${attemptCreateCalls}`;
        latestAttemptRow = {
          id: createdId,
          status: "IN_PROGRESS",
          isPaused: false,
          clientRequestId: data.clientRequestId ?? null,
          startedAt: new Date(),
          expiresAt: new Date(Date.now() + 3_600_000),
          currentQuestionIndex: 0,
          remainingSeconds: 3600,
          answers: exam60.map((eq) => ({
            questionId: eq.questionId,
            selectedOption: null,
          })),
        };
        return { id: createdId };
      }),
    ];

    try {
      const reqId = "click-req-uuid-1234";
      const firstStart = await startExamAttemptForSession(CADET_SESSION, {
        examId: "exam-sunday-60",
        forceNew: true,
        preferredLang: "en",
        clientRequestId: reqId,
        isRetry: false,
      });
      assert.deepEqual(firstStart, {
        ok: true,
        attemptId: "att-created-1",
        resumed: false,
      });
      assert.equal(updateManyCalls, 3);
      assert.equal(attemptCreateCalls, 1);

      // Same clientRequestId retry returns identical attemptId from DB without creating a duplicate
      const sameRequestRetry = await startExamAttemptForSession(CADET_SESSION, {
        examId: "exam-sunday-60",
        forceNew: true,
        preferredLang: "en",
        clientRequestId: reqId,
        isRetry: true,
      });
      assert.deepEqual(sameRequestRetry, firstStart);
      assert.equal(attemptCreateCalls, 1);

      // Intentional restart with a NEW clientRequestId finalizes the prior attempt and creates a fresh one
      const intentionalRestart = await startExamAttemptForSession(CADET_SESSION, {
        examId: "exam-sunday-60",
        forceNew: true,
        preferredLang: "en",
        clientRequestId: "fresh-restart-uuid-5678",
        isRetry: false,
      });
      assert.deepEqual(intentionalRestart, {
        ok: true,
        attemptId: "att-created-2",
        resumed: false,
      });
      assert.equal(attemptCreateCalls, 2);
    } finally {
      for (const restore of restores) restore();
    }
    passed += 1;
  }

  // Scenario 7: Cadet resumes an existing examination (active & paused)
  {
    let resumeTxRan = false;
    let attemptPaused = true;
    const restores = [
      patchMethod(prisma.exam, "findUnique", async () => ({
        id: "exam-daily-1",
        isPublished: true,
        durationMinutes: 20,
        marksPerCorrect: 1,
        negativeMarks: 0,
        questions: make60ExamQuestions().slice(0, 10),
      })),
      patchMethod(prisma.testAttempt, "findFirst", async () => ({
        id: attemptPaused ? "att-paused-1" : "att-active-2",
        status: "IN_PROGRESS",
        isPaused: attemptPaused,
        clientRequestId: null,
        startedAt: new Date(Date.now() - 120_000),
        expiresAt: new Date(Date.now() + 600_000),
        currentQuestionIndex: 3,
        remainingSeconds: 500,
        answers: [],
      })),
      patchMethod(prisma, "$transaction", async (fn: unknown, opts?: unknown) => {
        assert.deepEqual(opts, { maxWait: 5000, timeout: 15000 });
        if (typeof fn === "function") {
          resumeTxRan = true;
          return fn({
            testAttempt: {
              updateMany: async () => ({ count: 1 }),
            },
            attemptPauseEvent: {
              create: async () => ({ id: "pe-resume-1" }),
            },
          });
        }
        return null;
      }),
    ];

    try {
      const pausedResume = await startExamAttemptForSession(CADET_SESSION, {
        examId: "exam-daily-1",
        forceNew: false,
      });
      assert.deepEqual(pausedResume, {
        ok: true,
        attemptId: "att-paused-1",
        resumed: true,
      });
      assert.equal(resumeTxRan, true);

      attemptPaused = false;
      const activeResume = await startExamAttemptForSession(CADET_SESSION, {
        examId: "exam-daily-1",
        forceNew: false,
      });
      assert.deepEqual(activeResume, {
        ok: true,
        attemptId: "att-active-2",
        resumed: true,
      });
    } finally {
      for (const restore of restores) restore();
    }
    passed += 1;
  }

  // Scenario 8: Cadet submits an examination (pause batching, 60-Q scoring, and idempotent resubmit guard)
  {
    const exam60 = make60ExamQuestions();
    let createManyBatchSize = 0;
    let singleUpdatesCount = 0;
    let submittedData: Record<string, unknown> | null = null;
    let pauseEventCreated = false;
    let attemptStatus: "IN_PROGRESS" | "COMPLETED" = "IN_PROGRESS";

    const existingAnswers = exam60.slice(0, 50).map((eq) => ({
      id: `ans-${eq.questionId}`,
      attemptId: "att-submit-1",
      questionId: eq.questionId,
      selectedOption: null,
      status: "NOT_VISITED",
      isCorrect: null,
      timeSpentSeconds: 0,
    }));

    const restores = [
      patchMethod(prisma.testAttempt, "findUnique", async () => ({
        id: "att-submit-1",
        examId: "exam-sunday-60",
        userId: "cadet-primary",
        status: attemptStatus,
        isPaused: false,
        startedAt: new Date(Date.now() - 120_000),
        expiresAt: new Date(Date.now() + 1_200_000),
        currentQuestionIndex: 0,
        exam: {
          durationMinutes: 60,
          marksPerCorrect: 1,
          negativeMarks: 0.25,
          questions: exam60,
        },
        answers: existingAnswers,
      })),
      patchMethod(prisma, "$transaction", async (fn: unknown, opts?: unknown) => {
        assert.deepEqual(opts, { maxWait: 5000, timeout: 15000 });
        if (typeof fn === "function") {
          return fn({
            testAttempt: {
              updateMany: async ({ data }: { data: Record<string, unknown> }) => {
                if (data.status === "COMPLETED") {
                  submittedData = data;
                  attemptStatus = "COMPLETED";
                }
                return { count: 1 };
              },
            },
            attemptAnswer: {
              createMany: async ({ data }: { data: unknown[] }) => {
                createManyBatchSize += data.length;
                return { count: data.length };
              },
              update: async () => {
                singleUpdatesCount += 1;
                return { id: "ans-upd" };
              },
            },
            attemptPauseEvent: {
              create: async () => {
                pauseEventCreated = true;
                return { id: "pe-1" };
              },
            },
          });
        }
        return [];
      }),
    ];

    try {
      const pauseRes = await pauseAttemptForSession(
        CADET_SESSION,
        "att-submit-1",
        {
          currentQuestionIndex: 2,
          remainingSeconds: 1150,
          answers: [
            { questionId: "q-1", selectedOption: 0, status: "ANSWERED", timeSpentSeconds: 15 },
            { questionId: "q-55", selectedOption: 1, status: "ANSWERED", timeSpentSeconds: 10 },
          ],
        },
        true
      );
      assert.equal(pauseRes.ok, true);
      assert.equal(pauseEventCreated, true);
      assert.equal(createManyBatchSize, 1);
      assert.equal(singleUpdatesCount, 1);

      createManyBatchSize = 0;
      singleUpdatesCount = 0;
      const submitRes = await submitAttemptForSession(CADET_SESSION, "att-submit-1", {
        answers: [
          { questionId: "q-1", selectedOption: 0, status: "ANSWERED", timeSpentSeconds: 15 }, // +1
          { questionId: "q-2", selectedOption: 2, status: "ANSWERED", timeSpentSeconds: 12 }, // -0.25
        ],
      });
      assert.equal(submitRes.ok, true);
      if (submitRes.ok) {
        assert.equal(submitRes.score, 0.75);
      }
      assert.equal(createManyBatchSize, 10);
      assert.equal(singleUpdatesCount, 2);
      assert.ok(submittedData !== null);

      const resubmitRes = await submitAttemptForSession(CADET_SESSION, "att-submit-1", {
        answers: [],
      });
      assert.deepEqual(resubmitRes, {
        ok: true,
        attemptId: "att-submit-1",
        alreadySubmitted: true,
      });
    } finally {
      for (const restore of restores) restore();
    }
    passed += 1;
  }

  // Scenario 9: Simultaneous cross-instance concurrency (barrier + P2002 DB idempotency, completed/paused isolation, scoping)
  {
    const exam10 = make60ExamQuestions().slice(0, 10);
    type StoredAttempt = {
      id: string;
      examId: string;
      userId: string;
      clientRequestId: string | null;
      status: string;
      isPaused: boolean;
      startedAt: Date;
      expiresAt: Date;
      currentQuestionIndex: number;
      remainingSeconds: number;
      answers: Array<{ questionId: string; selectedOption: number | null }>;
    };
    const dbAttempts = new Map<string, StoredAttempt>();
    const uniqueKeyIndex = new Map<string, string>();
    let seq = 0;
    let createCalls = 0;
    let uniqueViolationCount = 0;

    // Barrier guarantees BOTH concurrent requests pass findFirst before either enters create()
    let barrierArrived = 0;
    let releaseBarrier: (() => void) | null = null;
    const bothPassedFindFirst = new Promise<void>((resolve) => {
      releaseBarrier = resolve;
    });

    const restores = [
      patchMethod(prisma.exam, "findUnique", async ({ where }: { where: { id: string } }) => ({
        id: where.id,
        isPublished: true,
        durationMinutes: 20,
        marksPerCorrect: 1,
        negativeMarks: 0,
        questions: exam10,
      })),
      patchMethod(
        prisma.testAttempt,
        "findUnique",
        async ({
          where,
        }: {
          where: {
            id?: string;
            userId_examId_clientRequestId?: {
              userId: string;
              examId: string;
              clientRequestId: string;
            };
          };
        }) => {
          if (where.id) return dbAttempts.get(where.id) ?? null;
          if (where.userId_examId_clientRequestId) {
            const { userId, examId, clientRequestId } =
              where.userId_examId_clientRequestId;
            const id = uniqueKeyIndex.get(`${userId}:${examId}:${clientRequestId}`);
            return id ? dbAttempts.get(id) ?? null : null;
          }
          return null;
        }
      ),
      patchMethod(
        prisma.testAttempt,
        "findFirst",
        async ({ where }: { where: { examId: string; userId: string } }) => {
          const matches = Array.from(dbAttempts.values())
            .filter((a) => a.examId === where.examId && a.userId === where.userId)
            .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
          if (barrierArrived < 2) {
            barrierArrived += 1;
            if (barrierArrived === 2 && releaseBarrier) {
              releaseBarrier();
            }
            await bothPassedFindFirst;
          }
          return matches[0] ?? null;
        }
      ),
      patchMethod(prisma.siteSetting, "findUnique", async () => ({
        id: "default",
        cadetName: "Cadet Arjun",
        defaultLanguage: "en",
      })),
      patchMethod(prisma, "$transaction", async (fn: unknown) => {
        if (typeof fn === "function") {
          return fn({
            testAttempt: {
              updateMany: async ({
                where,
                data,
              }: {
                where: { id: string; status?: string };
                data: { status?: string; isPaused?: boolean };
              }) => {
                const existing = dbAttempts.get(where.id);
                if (!existing || (where.status && existing.status !== where.status)) {
                  return { count: 0 };
                }
                if (data.status) existing.status = data.status;
                if (typeof data.isPaused === "boolean") {
                  existing.isPaused = data.isPaused;
                }
                return { count: 1 };
              },
            },
            attemptAnswer: {
              updateMany: async () => ({ count: 0 }),
            },
          });
        }
        return [];
      }),
      patchMethod(
        prisma.testAttempt,
        "create",
        async ({
          data,
        }: {
          data: {
            examId: string;
            userId: string;
            clientRequestId?: string | null;
          };
        }) => {
          createCalls += 1;
          const reqId = data.clientRequestId ?? null;
          const uKey = reqId ? `${data.userId}:${data.examId}:${reqId}` : null;
          if (uKey && uniqueKeyIndex.has(uKey)) {
            uniqueViolationCount += 1;
            throw Object.assign(new Error("Unique constraint failed"), {
              code: "P2002",
            });
          }
          seq += 1;
          const created: StoredAttempt = {
            id: `att-race-${seq}`,
            examId: data.examId,
            userId: data.userId,
            clientRequestId: reqId,
            status: "IN_PROGRESS",
            isPaused: false,
            startedAt: new Date(),
            expiresAt: new Date(Date.now() + 1_200_000),
            currentQuestionIndex: 0,
            remainingSeconds: 1200,
            answers: exam10.map((eq) => ({
              questionId: eq.questionId,
              selectedOption: null,
            })),
          };
          dbAttempts.set(created.id, created);
          if (uKey) uniqueKeyIndex.set(uKey, created.id);
          return { id: created.id };
        }
      ),
    ];

    try {
      const sharedReqId = "concurrent-req-uuid-9999";
      const [resA, resB] = await Promise.all([
        startExamAttemptForSession(CADET_SESSION, {
          examId: "exam-concurrent-1",
          forceNew: true,
          preferredLang: "en",
          clientRequestId: sharedReqId,
          isRetry: false,
        }),
        startExamAttemptForSession(CADET_SESSION, {
          examId: "exam-concurrent-1",
          forceNew: true,
          preferredLang: "en",
          clientRequestId: sharedReqId,
          isRetry: true,
        }),
      ]);

      assert.deepEqual(resA, { ok: true, attemptId: "att-race-1", resumed: false });
      assert.deepEqual(resB, { ok: true, attemptId: "att-race-1", resumed: false });
      assert.equal(dbAttempts.size, 1);
      assert.equal(createCalls, 2);
      assert.equal(uniqueViolationCount, 1);

      // Replaying same clientRequestId once the attempt is COMPLETED or PAUSED must return 409, never reuse it
      const createdRow = dbAttempts.get("att-race-1")!;
      createdRow.isPaused = true;
      const pausedReplay = await startExamAttemptForSession(CADET_SESSION, {
        examId: "exam-concurrent-1",
        forceNew: true,
        clientRequestId: sharedReqId,
      });
      assert.equal(pausedReplay.ok, false);
      if (!pausedReplay.ok) assert.equal(pausedReplay.status, 409);

      createdRow.isPaused = false;
      createdRow.status = "COMPLETED";
      const completedReplay = await startExamAttemptForSession(CADET_SESSION, {
        examId: "exam-concurrent-1",
        forceNew: true,
        clientRequestId: sharedReqId,
      });
      assert.equal(completedReplay.ok, false);
      if (!completedReplay.ok) assert.equal(completedReplay.status, 409);

      // Different userId or different examId with the same clientRequestId stays isolated
      const otherExamRes = await startExamAttemptForSession(CADET_SESSION, {
        examId: "exam-concurrent-2",
        forceNew: true,
        clientRequestId: sharedReqId,
      });
      assert.deepEqual(otherExamRes, {
        ok: true,
        attemptId: "att-race-2",
        resumed: false,
      });
    } finally {
      for (const restore of restores) restore();
    }
    passed += 1;
  }

  // Scenario 10: Failed exam-start request followed by client retry reusing exact clientRequestId
  {
    let networkCalls = 0;
    const sentBodies: Array<{ clientRequestId?: string; isRetry?: boolean; forceNew?: boolean }> = [];
    const exam10 = make60ExamQuestions().slice(0, 10);
    const dbByKey = new Map<string, string>();
    let seq = 0;

    const restores = [
      patchMethod(prisma.exam, "findUnique", async () => ({
        id: "exam-retry-1",
        isPublished: true,
        durationMinutes: 20,
        marksPerCorrect: 1,
        negativeMarks: 0,
        questions: exam10,
      })),
      patchMethod(
        prisma.testAttempt,
        "findUnique",
        async ({
          where,
        }: {
          where: {
            userId_examId_clientRequestId?: {
              userId: string;
              examId: string;
              clientRequestId: string;
            };
          };
        }) => {
          const k = where.userId_examId_clientRequestId;
          if (!k) return null;
          const id = dbByKey.get(`${k.userId}:${k.examId}:${k.clientRequestId}`);
          return id ? { id, status: "IN_PROGRESS", isPaused: false } : null;
        }
      ),
      patchMethod(prisma.testAttempt, "findFirst", async () => null),
      patchMethod(prisma.siteSetting, "findUnique", async () => ({
        id: "default",
        cadetName: "Cadet Arjun",
        defaultLanguage: "en",
      })),
      patchMethod(
        prisma.testAttempt,
        "create",
        async ({ data }: { data: { userId: string; examId: string; clientRequestId?: string | null } }) => {
          seq += 1;
          const id = `att-retry-${seq}`;
          if (data.clientRequestId) {
            dbByKey.set(`${data.userId}:${data.examId}:${data.clientRequestId}`, id);
          }
          return { id };
        }
      ),
    ];

    try {
      const clientRes = await startOnlineExamAttempt({
        examId: "exam-retry-1",
        forceNew: true,
        preferredLang: "en",
        retryDelayMs: 0,
        fetchImpl: async (_input, init) => {
          networkCalls += 1;
          const parsed = JSON.parse(String(init?.body || "{}")) as {
            clientRequestId?: string;
            isRetry?: boolean;
            forceNew?: boolean;
          };
          sentBodies.push(parsed);
          if (networkCalls === 1) {
            // Simulate Request 1 dropping before server write
            throw new DOMException("The operation was aborted.", "AbortError");
          }
          const svcRes = await startExamAttemptForSession(CADET_SESSION, {
            examId: "exam-retry-1",
            forceNew: parsed.forceNew,
            preferredLang: "en",
            clientRequestId: parsed.clientRequestId,
            isRetry: parsed.isRetry,
          });
          if (!svcRes.ok) {
            throw new Error(svcRes.error);
          }
          return new Response(
            JSON.stringify({ attemptId: svcRes.attemptId, resumed: svcRes.resumed }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        },
      });

      assert.equal(networkCalls, 2);
      assert.equal(seq, 1);
      assert.equal(sentBodies[0].isRetry, false);
      assert.equal(sentBodies[1].isRetry, true);
      assert.equal(sentBodies[0].clientRequestId, sentBodies[1].clientRequestId);
      assert.deepEqual(clientRes, {
        ok: true,
        connectivity: "ONLINE",
        attemptId: "att-retry-1",
        resumed: false,
      });
    } finally {
      for (const restore of restores) restore();
    }
    passed += 1;
  }

  console.log(`All ${passed} online examination connectivity & flow suites passed.`);
}

void runTests().catch((err) => {
  console.error("Test failure:", err);
  process.exitCode = 1;
});
