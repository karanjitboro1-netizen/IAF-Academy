import { createHash, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/db";
import { validateExamPackage } from "@/lib/exam-validation";
import { sendExamPublishedNotifications } from "@/lib/push";

export function isCloudProductionRuntime(hostHeader?: string | null): boolean {
  if (process.env.DATABASE_URL?.startsWith("file:")) return false;
  if (
    hostHeader &&
    (hostHeader.startsWith("localhost") ||
      hostHeader.startsWith("127.0.0.1") ||
      hostHeader.startsWith("[::1]"))
  ) {
    return false;
  }
  return (
    process.env.VERCEL_ENV === "production" &&
    Boolean(process.env.VERCEL_URL)
  );
}

export interface SyncQuestionItem {
  sourceQuestionId: string;
  sectionName: string;
  orderIndex: number;
  subject: string;
  topic: string;
  difficulty: string;
  examTrack: string;
  questionEn: string;
  questionHi: string;
  optionsEn: string[];
  optionsHi: string[];
  correctOption: number;
  explanationEn: string;
  explanationHi: string;
  explanationImage?: string | null;
}

export interface ExamSyncPackageBody {
  packageId: string;
  sourceExamId: string;
  sourceOrigin: string;
  submittedBy: string;
  submittedRole: string;
  exam: {
    titleEn: string;
    titleHi: string;
    descriptionEn: string;
    descriptionHi: string;
    type: string;
    subjectFilter: string | null;
    examTrack: string;
    difficulty: string;
    durationMinutes: number;
    marksPerCorrect: number;
    negativeMarks: number;
    scheduledDate: string | null;
  };
  questions: SyncQuestionItem[];
}

export function normalizeSyncPackage(
  pkg: ExamSyncPackageBody
): ExamSyncPackageBody {
  return {
    packageId: String(pkg.packageId ?? "").trim(),
    sourceExamId: String(pkg.sourceExamId ?? "").trim(),
    sourceOrigin: String(pkg.sourceOrigin ?? "localhost").trim() || "localhost",
    submittedBy: String(pkg.submittedBy ?? "").trim(),
    submittedRole: String(pkg.submittedRole ?? "").trim(),
    exam: {
      titleEn: String(pkg.exam?.titleEn ?? "").trim(),
      titleHi: String(pkg.exam?.titleHi || pkg.exam?.titleEn || "").trim(),
      descriptionEn: String(pkg.exam?.descriptionEn ?? "").trim(),
      descriptionHi: String(
        pkg.exam?.descriptionHi || pkg.exam?.descriptionEn || ""
      ).trim(),
      type: String(pkg.exam?.type || "DAILY").trim(),
      subjectFilter: pkg.exam?.subjectFilter
        ? String(pkg.exam.subjectFilter).trim()
        : null,
      examTrack: String(pkg.exam?.examTrack || "FOUNDATION_6_9").trim(),
      difficulty: String(pkg.exam?.difficulty || "PROGRESSIVE").trim(),
      durationMinutes: Number(pkg.exam?.durationMinutes ?? 20),
      marksPerCorrect: Number(pkg.exam?.marksPerCorrect ?? 1),
      negativeMarks: Number(pkg.exam?.negativeMarks ?? 0),
      scheduledDate: pkg.exam?.scheduledDate
        ? String(pkg.exam.scheduledDate).trim()
        : null,
    },
    questions: (Array.isArray(pkg.questions) ? pkg.questions : []).map(
      (q, idx) => {
        const optsEn = (Array.isArray(q.optionsEn) ? q.optionsEn : []).map(
          (o) => String(o ?? "").trim()
        );
        const optsHiRaw = Array.isArray(q.optionsHi) ? q.optionsHi : [];
        const optsHi = optsEn.map((enOpt, i) =>
          String(optsHiRaw[i] || enOpt).trim()
        );
        const questionEn = String(q.questionEn ?? "").trim();
        const explanationEn = String(q.explanationEn ?? "").trim();
        return {
          sourceQuestionId: String(q.sourceQuestionId ?? "").trim(),
          sectionName: String(q.sectionName || q.subject || "").trim(),
          orderIndex:
            typeof q.orderIndex === "number" && Number.isFinite(q.orderIndex)
              ? q.orderIndex
              : idx,
          subject: String(q.subject ?? "").trim(),
          topic: String(q.topic ?? "").trim(),
          difficulty: String(q.difficulty || "LEVEL_1").trim(),
          examTrack: String(q.examTrack || "FOUNDATION_6_9").trim(),
          questionEn,
          questionHi: String(q.questionHi || questionEn).trim(),
          optionsEn: optsEn,
          optionsHi: optsHi,
          correctOption: Number(q.correctOption),
          explanationEn,
          explanationHi: String(q.explanationHi || explanationEn).trim(),
          explanationImage: q.explanationImage
            ? String(q.explanationImage).trim() || null
            : null,
        };
      }
    ),
  };
}

export function canonicalPackageString(pkg: ExamSyncPackageBody): string {
  return JSON.stringify(normalizeSyncPackage(pkg));
}

export function computePackageChecksum(pkg: ExamSyncPackageBody): string {
  return createHash("sha256")
    .update(canonicalPackageString(pkg), "utf8")
    .digest("hex");
}

export function verifyPackageChecksum(
  pkg: ExamSyncPackageBody,
  providedHex: string
): boolean {
  if (!/^[a-f0-9]{64}$/i.test(providedHex)) return false;
  const expected = computePackageChecksum(pkg);
  return timingSafeEqual(
    Buffer.from(expected, "hex"),
    Buffer.from(providedHex.toLowerCase(), "hex")
  );
}

function questionMatchesExactly(
  existing: {
    subject: string;
    topic: string;
    difficulty: string;
    examTrack: string;
    questionEn: string;
    questionHi: string;
    optionsEn: string;
    optionsHi: string;
    correctOption: number;
    explanationEn: string;
    explanationHi: string;
    explanationImage: string | null;
  },
  incoming: SyncQuestionItem
): boolean {
  const expectedOptsEn = JSON.stringify(incoming.optionsEn);
  const expectedOptsHi = JSON.stringify(
    incoming.optionsHi && incoming.optionsHi.length === 4
      ? incoming.optionsHi
      : incoming.optionsEn
  );
  return (
    existing.subject === incoming.subject &&
    existing.topic === incoming.topic &&
    existing.difficulty === (incoming.difficulty || "LEVEL_1") &&
    existing.examTrack === (incoming.examTrack || "FOUNDATION_6_9") &&
    existing.questionEn === incoming.questionEn &&
    existing.questionHi === (incoming.questionHi || incoming.questionEn) &&
    existing.optionsEn === expectedOptsEn &&
    existing.optionsHi === expectedOptsHi &&
    existing.correctOption === incoming.correctOption &&
    existing.explanationEn === (incoming.explanationEn || "") &&
    existing.explanationHi ===
      (incoming.explanationHi || incoming.explanationEn || "") &&
    (existing.explanationImage || null) === (incoming.explanationImage || null)
  );
}

export async function bumpCatalogVersion(): Promise<number> {
  const updated = await prisma.siteSetting.upsert({
    where: { id: "default" },
    update: {
      catalogVersion: { increment: 1 },
      lastPublishedAt: new Date(),
    },
    create: {
      id: "default",
      catalogVersion: 2,
      lastPublishedAt: new Date(),
    },
    select: { catalogVersion: true },
  });
  return updated.catalogVersion;
}

/**
 * Approves a PENDING/FAILED ExamPublicationRequest, validates all exam & question data,
 * atomically writes a brand-new Exam and non-overwriting Questions to the database,
 * verifies the committed row, increments catalogVersion, and dispatches push alerts.
 */
export async function approveAndPublishPackage(
  requestId: string,
  approverUsername: string
): Promise<{
  ok: boolean;
  status: "PUBLISHED" | "FAILED";
  publishedExamId?: string;
  verifiedQuestionCount?: number;
  notifiedCount?: number;
  attemptedPushCount?: number;
  error?: string;
}> {
  const reqRow = await prisma.examPublicationRequest.findUnique({
    where: { id: requestId },
  });

  if (!reqRow) {
    throw new Error("Publication request not found.");
  }

  if (reqRow.status === "PUBLISHED" && reqRow.publishedExamId) {
    const existingExam = await prisma.exam.findUnique({
      where: { id: reqRow.publishedExamId },
      include: { _count: { select: { questions: true } } },
    });
    if (existingExam) {
      return {
        ok: true,
        status: "PUBLISHED",
        publishedExamId: existingExam.id,
        verifiedQuestionCount: existingExam._count.questions,
        notifiedCount: reqRow.notifiedCount,
        attemptedPushCount: reqRow.notifiedCount,
      };
    }
  }

  if (reqRow.status === "REJECTED" || reqRow.status === "ROLLED_BACK") {
    throw new Error(
      `Requests in status "${reqRow.status}" cannot be re-published directly. Resubmit from Localhost if desired.`
    );
  }

  let pkg: ExamSyncPackageBody;
  try {
    pkg = JSON.parse(reqRow.payloadJson) as ExamSyncPackageBody;
  } catch {
    await prisma.examPublicationRequest.update({
      where: { id: requestId },
      data: {
        status: "FAILED",
        errorMessage: "Corrupted examination package JSON.",
        retryCount: { increment: 1 },
      },
    });
    return {
      ok: false,
      status: "FAILED",
      error: "Corrupted examination package JSON.",
    };
  }

  if (!verifyPackageChecksum(pkg, reqRow.checksum)) {
    await prisma.examPublicationRequest.update({
      where: { id: requestId },
      data: {
        status: "FAILED",
        errorMessage: "Package SHA-256 checksum verification failed.",
        retryCount: { increment: 1 },
      },
    });
    return {
      ok: false,
      status: "FAILED",
      error: "Package SHA-256 checksum verification failed.",
    };
  }

  const validation = validateExamPackage({
    titleEn: pkg.exam.titleEn,
    titleHi: pkg.exam.titleHi,
    type: pkg.exam.type,
    examTrack: pkg.exam.examTrack,
    difficulty: pkg.exam.difficulty,
    durationMinutes: pkg.exam.durationMinutes,
    marksPerCorrect: pkg.exam.marksPerCorrect,
    negativeMarks: pkg.exam.negativeMarks,
    questions: pkg.questions || [],
  });

  if (!validation.valid) {
    const errText = validation.errors.join(" ");
    await prisma.examPublicationRequest.update({
      where: { id: requestId },
      data: {
        status: "FAILED",
        errorMessage: errText,
        retryCount: { increment: 1 },
      },
    });
    return {
      ok: false,
      status: "FAILED",
      error: errText,
    };
  }

  // Mark Approved -> Publishing (never bypasses Owner approval)
  await prisma.examPublicationRequest.update({
    where: { id: requestId },
    data: {
      status: "PUBLISHING",
      approvedBy: approverUsername,
      approvedAt: new Date(),
      errorMessage: null,
    },
  });

  try {
    const createdExam = await prisma.$transaction(
      async (tx) => {
        const linkedQuestionIds: Array<{
          questionId: string;
          sectionName: string;
          orderIndex: number;
        }> = [];

        const sourceIds = pkg.questions
          .map((q) => q.sourceQuestionId)
          .filter(Boolean);
        const existingById =
          sourceIds.length > 0
            ? await tx.question.findMany({
                where: { id: { in: sourceIds } },
              })
            : [];
        const byIdMap = new Map(existingById.map((item) => [item.id, item]));

        const questionTexts = Array.from(
          new Set(pkg.questions.map((q) => q.questionEn).filter(Boolean))
        );
        const existingByText =
          questionTexts.length > 0
            ? await tx.question.findMany({
                where: { questionEn: { in: questionTexts } },
              })
            : [];

        for (const q of pkg.questions) {
          let resolvedQuestionId: string | null = null;

          // Strictly check FULL content equality before reusing any existing Question record.
          // Never overwrite an existing record just because its local ID matches!
          if (q.sourceQuestionId) {
            const byId = byIdMap.get(q.sourceQuestionId);
            if (byId && questionMatchesExactly(byId, q)) {
              resolvedQuestionId = byId.id;
            }
          }

          if (!resolvedQuestionId) {
            const exactMatch = existingByText.find(
              (c) =>
                c.subject === q.subject &&
                c.correctOption === q.correctOption &&
                questionMatchesExactly(c, q)
            );
            if (exactMatch) {
              resolvedQuestionId = exactMatch.id;
            }
          }

          if (!resolvedQuestionId) {
            const createdQ = await tx.question.create({
              data: {
                subject: q.subject,
                topic: q.topic,
                difficulty: q.difficulty || "LEVEL_1",
                examTrack: q.examTrack || "FOUNDATION_6_9",
                questionEn: q.questionEn,
                questionHi: q.questionHi || q.questionEn,
                optionsEn: JSON.stringify(q.optionsEn),
                optionsHi: JSON.stringify(
                  q.optionsHi && q.optionsHi.length === 4
                    ? q.optionsHi
                    : q.optionsEn
                ),
                correctOption: q.correctOption,
                explanationEn: q.explanationEn || "",
                explanationHi: q.explanationHi || q.explanationEn || "",
                explanationImage: q.explanationImage?.trim() || null,
                isActive: true,
              },
            });
            resolvedQuestionId = createdQ.id;
            byIdMap.set(createdQ.id, createdQ);
            existingByText.push(createdQ);
          }

          linkedQuestionIds.push({
            questionId: resolvedQuestionId,
            sectionName: q.sectionName || q.subject,
            orderIndex: q.orderIndex,
          });
        }

        // Always create a brand-new Exam ID on target database (never overwrite an existing Exam)
        const exam = await tx.exam.create({
          data: {
            titleEn: pkg.exam.titleEn,
            titleHi: pkg.exam.titleHi || pkg.exam.titleEn,
            descriptionEn: pkg.exam.descriptionEn || "",
            descriptionHi: pkg.exam.descriptionHi || pkg.exam.descriptionEn || "",
            type: pkg.exam.type || "DAILY",
            subjectFilter: pkg.exam.subjectFilter || null,
            examTrack: pkg.exam.examTrack || "FOUNDATION_6_9",
            difficulty: pkg.exam.difficulty || "PROGRESSIVE",
            durationMinutes: Math.max(5, Number(pkg.exam.durationMinutes || 20)),
            marksPerCorrect: Math.max(0.25, Number(pkg.exam.marksPerCorrect ?? 1)),
            negativeMarks: Math.max(0, Number(pkg.exam.negativeMarks ?? 0)),
            scheduledDate: pkg.exam.scheduledDate || null,
            isPublished: true,
            questions: {
              create: linkedQuestionIds.map((item, idx) => ({
                questionId: item.questionId,
                sectionName: item.sectionName,
                orderIndex: typeof item.orderIndex === "number" ? item.orderIndex : idx,
              })),
            },
          },
          include: {
            _count: { select: { questions: true } },
          },
        });

        if (exam._count.questions !== pkg.questions.length) {
          throw new Error(
            `Database question link mismatch (${exam._count.questions}/${pkg.questions.length}). Rolled back.`
          );
        }

        await tx.siteSetting.upsert({
          where: { id: "default" },
          update: {
            catalogVersion: { increment: 1 },
            lastPublishedAt: new Date(),
          },
          create: {
            id: "default",
            catalogVersion: 2,
            lastPublishedAt: new Date(),
          },
        });

        return exam;
      },
      { maxWait: 10_000, timeout: 30_000 }
    );

    const verifiedExam = await prisma.exam.findUnique({
      where: { id: createdExam.id },
      include: { _count: { select: { questions: true } } },
    });

    if (
      !verifiedExam ||
      !verifiedExam.isPublished ||
      verifiedExam._count.questions !== pkg.questions.length
    ) {
      throw new Error("Post-commit database verification failed.");
    }

    await prisma.examPublicationRequest.update({
      where: { id: requestId },
      data: {
        status: "PUBLISHED",
        publishedExamId: verifiedExam.id,
        publishedAt: new Date(),
        errorMessage: null,
      },
    });

    const pushResult = await sendExamPublishedNotifications({
      id: verifiedExam.id,
      titleEn: verifiedExam.titleEn,
      titleHi: verifiedExam.titleHi,
      questionCount: verifiedExam._count.questions,
      durationMinutes: verifiedExam.durationMinutes,
    });

    await prisma.examPublicationRequest.update({
      where: { id: requestId },
      data: {
        notifiedCount: pushResult.notifiedCount,
      },
    });

    return {
      ok: true,
      status: "PUBLISHED",
      publishedExamId: verifiedExam.id,
      verifiedQuestionCount: verifiedExam._count.questions,
      notifiedCount: pushResult.notifiedCount,
      attemptedPushCount: pushResult.attemptedCount,
    };
  } catch (err: unknown) {
    const errMsg =
      err instanceof Error ? err.message : "Unknown database publication error.";
    await prisma.examPublicationRequest.update({
      where: { id: requestId },
      data: {
        status: "FAILED",
        errorMessage: errMsg,
        retryCount: { increment: 1 },
      },
    });
    return {
      ok: false,
      status: "FAILED",
      error: errMsg,
    };
  }
}

/**
 * Safely rolls back a previously published synced exam by unpublishing it
 * without deleting historical TestAttempts, AttemptAnswers, or Questions.
 */
export async function rollbackPublishedPackage(
  requestId: string,
  ownerUsername: string
): Promise<{
  ok: boolean;
  status: "ROLLED_BACK";
  publishedExamId: string | null;
  preservedAttemptCount: number;
}> {
  const reqRow = await prisma.examPublicationRequest.findUnique({
    where: { id: requestId },
  });

  if (!reqRow) {
    throw new Error("Publication request not found.");
  }

  if (reqRow.status !== "PUBLISHED" || !reqRow.publishedExamId) {
    throw new Error("Only PUBLISHED examinations can be rolled back.");
  }

  const targetExamId = reqRow.publishedExamId;
  const attemptCount = await prisma.testAttempt.count({
    where: { examId: targetExamId },
  });

  await prisma.$transaction(async (tx) => {
    const existingExam = await tx.exam.findUnique({
      where: { id: targetExamId },
      select: { id: true },
    });

    if (existingExam) {
      await tx.exam.update({
        where: { id: targetExamId },
        data: { isPublished: false },
      });
    }

    await tx.examPublicationRequest.update({
      where: { id: requestId },
      data: {
        status: "ROLLED_BACK",
        errorMessage: `Rolled back safely by @${ownerUsername} (${attemptCount} attempt(s) preserved).`,
      },
    });

    await tx.siteSetting.upsert({
      where: { id: "default" },
      update: {
        catalogVersion: { increment: 1 },
        lastPublishedAt: new Date(),
      },
      create: {
        id: "default",
        catalogVersion: 2,
        lastPublishedAt: new Date(),
      },
    });
  });

  return {
    ok: true,
    status: "ROLLED_BACK",
    publishedExamId: targetExamId,
    preservedAttemptCount: attemptCount,
  };
}
