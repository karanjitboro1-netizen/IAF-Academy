import type { VerifiedSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { evaluateAttempt } from "@/lib/evaluator";

export interface AnswerSnapshotInput {
  questionId: string;
  selectedOption: number | null;
  status: string;
  timeSpentSeconds?: number;
}

type ExamQuestionWithSubject = {
  questionId: string;
  sectionName: string;
  question: {
    subject: string;
    correctOption: number;
  };
};

type ExistingAnswerRow = {
  questionId: string;
  selectedOption: number | null;
  status: string;
  isCorrect: boolean | null;
  timeSpentSeconds: number;
};

const ATTEMPT_TX_OPTIONS = { maxWait: 5000, timeout: 15000 };

function isPrismaUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === "P2002"
  );
}

async function resolveByClientRequestId(
  userId: string,
  examId: string,
  clientRequestId: string
): Promise<
  | { ok: true; attemptId: string; resumed: boolean }
  | { ok: false; status: number; error: string }
  | null
> {
  const existing = await prisma.testAttempt.findUnique({
    where: {
      userId_examId_clientRequestId: {
        userId,
        examId,
        clientRequestId,
      },
    },
  });
  if (!existing) return null;
  if (existing.status === "IN_PROGRESS" && !existing.isPaused) {
    return { ok: true, attemptId: existing.id, resumed: false };
  }
  return {
    ok: false,
    status: 409,
    error:
      "This start request has already been processed and the attempt is paused or completed.",
  };
}

async function applyBulkCorrectnessAndFinalize(
  attemptId: string,
  questions: ExamQuestionWithSubject[],
  answers: Array<{ questionId: string; selectedOption: number | null }>,
  marksPerCorrect: number,
  negativeMarks: number,
  elapsedSeconds: number,
  remainingSeconds: number
) {
  const answerMap = new Map(answers.map((a) => [a.questionId, a]));
  const evalResult = evaluateAttempt(
    questions.map((eq) => ({
      questionId: eq.questionId,
      subject: eq.question.subject,
      sectionName: eq.sectionName,
      correctOption: eq.question.correctOption,
      selectedOption: answerMap.get(eq.questionId)?.selectedOption ?? null,
    })),
    marksPerCorrect,
    negativeMarks
  );

  const correctQuestionIds = evalResult.itemResults
    .filter((r) => r.isCorrect === true)
    .map((r) => r.questionId);
  const incorrectQuestionIds = evalResult.itemResults
    .filter((r) => r.isCorrect === false)
    .map((r) => r.questionId);
  const unattemptedQuestionIds = evalResult.itemResults
    .filter((r) => r.isCorrect === null)
    .map((r) => r.questionId);

  await prisma.$transaction(async (tx) => {
    const finalizedHeader = await tx.testAttempt.updateMany({
      where: { id: attemptId, status: "IN_PROGRESS" },
      data: {
        status: "COMPLETED",
        isPaused: false,
        pausedAt: null,
        submittedAt: new Date(),
        remainingSeconds,
        timeSpentSeconds: elapsedSeconds,
        totalQuestions: evalResult.totalQuestions,
        correctCount: evalResult.correctCount,
        incorrectCount: evalResult.incorrectCount,
        unattemptedCount: evalResult.unattemptedCount,
        score: evalResult.score,
        maxScore: evalResult.maxScore,
        percentage: evalResult.percentage,
        sectionBreakdown: JSON.stringify(evalResult.sectionBreakdown),
      },
    });

    if (finalizedHeader.count === 0) {
      return;
    }

    if (correctQuestionIds.length > 0) {
      await tx.attemptAnswer.updateMany({
        where: { attemptId, questionId: { in: correctQuestionIds } },
        data: { isCorrect: true },
      });
    }
    if (incorrectQuestionIds.length > 0) {
      await tx.attemptAnswer.updateMany({
        where: { attemptId, questionId: { in: incorrectQuestionIds } },
        data: { isCorrect: false },
      });
    }
    if (unattemptedQuestionIds.length > 0) {
      await tx.attemptAnswer.updateMany({
        where: { attemptId, questionId: { in: unattemptedQuestionIds } },
        data: { isCorrect: null },
      });
    }
  }, ATTEMPT_TX_OPTIONS);

  return evalResult;
}

export async function finalizeAttemptInDb(attemptId: string) {
  const attempt = await prisma.testAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: {
        include: {
          questions: {
            include: { question: true },
            orderBy: { orderIndex: "asc" },
          },
        },
      },
      answers: true,
    },
  });
  if (!attempt) return null;
  if (attempt.status === "COMPLETED") return attempt;

  const elapsedSeconds = Math.min(
    attempt.exam.durationMinutes * 60,
    Math.max(0, Math.round((Date.now() - attempt.startedAt.getTime()) / 1000))
  );
  const remainingSeconds = Math.max(
    0,
    attempt.exam.durationMinutes * 60 - elapsedSeconds
  );

  await applyBulkCorrectnessAndFinalize(
    attemptId,
    attempt.exam.questions,
    attempt.answers,
    attempt.exam.marksPerCorrect,
    attempt.exam.negativeMarks,
    elapsedSeconds,
    remainingSeconds
  );

  return prisma.testAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: {
        include: {
          questions: {
            include: { question: true },
            orderBy: { orderIndex: "asc" },
          },
        },
      },
      answers: true,
    },
  });
}

export async function startExamAttemptForSession(
  session: VerifiedSession,
  body: {
    examId: string;
    forceNew?: boolean;
    preferredLang?: string;
    clientRequestId?: string;
    isRetry?: boolean;
  }
): Promise<
  | { ok: true; attemptId: string; resumed: boolean }
  | { ok: false; status: number; error: string }
> {
  const cleanRequestId =
    typeof body.clientRequestId === "string" && body.clientRequestId.trim()
      ? body.clientRequestId.trim().slice(0, 80)
      : null;

  const exam = await prisma.exam.findUnique({
    where: { id: body.examId },
    include: {
      questions: {
        include: { question: true },
        orderBy: { orderIndex: "asc" },
      },
    },
  });

  if (!exam || !exam.isPublished || exam.questions.length === 0) {
    return {
      ok: false,
      status: 404,
      error: "Examination not found or has no questions",
    };
  }

  // DB-backed idempotency check across all serverless instances before touching any existing attempt
  if (cleanRequestId) {
    const existingByReq = await resolveByClientRequestId(
      session.userId,
      exam.id,
      cleanRequestId
    );
    if (existingByReq) {
      return existingByReq;
    }
  }

  // Strictly scope attempt lookup to the authenticated userId (prevents Cadet/Mentor mixing)
  const latestAttempt = await prisma.testAttempt.findFirst({
    where: { examId: exam.id, userId: session.userId },
    include: { answers: true },
    orderBy: { startedAt: "desc" },
  });

  if (latestAttempt?.status === "IN_PROGRESS") {
    // Handle narrow concurrent window where a sibling request committed with the same clientRequestId
    // between our top-level findUnique and findFirst checks.
    if (cleanRequestId && latestAttempt.clientRequestId === cleanRequestId) {
      if (!latestAttempt.isPaused) {
        return { ok: true, attemptId: latestAttempt.id, resumed: false };
      }
      return {
        ok: false,
        status: 409,
        error:
          "This start request has already been processed and the attempt is paused or completed.",
      };
    }

    if (latestAttempt.isPaused && !body.forceNew) {
      const resumeRemaining = Math.max(
        1,
        latestAttempt.remainingSeconds || exam.durationMinutes * 60
      );
      await prisma.$transaction(async (tx) => {
        const updated = await tx.testAttempt.updateMany({
          where: {
            id: latestAttempt.id,
            status: "IN_PROGRESS",
            isPaused: true,
          },
          data: {
            isPaused: false,
            pausedAt: null,
            expiresAt: new Date(Date.now() + resumeRemaining * 1000),
          },
        });
        if (updated.count > 0) {
          await tx.attemptPauseEvent.create({
            data: {
              attemptId: latestAttempt.id,
              userId: session.userId,
              accountRole: session.role,
              action: "RESUME",
              questionIndex: latestAttempt.currentQuestionIndex,
              remainingSeconds: resumeRemaining,
            },
          });
        }
      }, ATTEMPT_TX_OPTIONS);

      return { ok: true, attemptId: latestAttempt.id, resumed: true };
    }

    const isExpired =
      !latestAttempt.isPaused &&
      Date.now() >= latestAttempt.expiresAt.getTime();

    if (!isExpired && !body.forceNew) {
      return { ok: true, attemptId: latestAttempt.id, resumed: true };
    }

    await applyBulkCorrectnessAndFinalize(
      latestAttempt.id,
      exam.questions,
      latestAttempt.answers,
      exam.marksPerCorrect,
      exam.negativeMarks,
      exam.durationMinutes * 60,
      0
    );
  }

  const setting = await prisma.siteSetting.findUnique({
    where: { id: "default" },
  });

  const now = new Date();
  const durationSeconds = exam.durationMinutes * 60;
  const expiresAt = new Date(now.getTime() + durationSeconds * 1000);
  const preferredLang =
    body.preferredLang === "hi" || body.preferredLang === "both"
      ? body.preferredLang
      : setting?.defaultLanguage || "en";

  const candidateDisplayName =
    session.role === "CADET" && session.userId === "cadet-primary"
      ? setting?.cadetName || session.displayName
      : session.displayName;

  try {
    const attempt = await prisma.testAttempt.create({
      data: {
        examId: exam.id,
        userId: session.userId,
        accountRole: session.role,
        candidateName: candidateDisplayName,
        clientRequestId: cleanRequestId,
        status: "IN_PROGRESS",
        preferredLang,
        startedAt: now,
        expiresAt,
        remainingSeconds: durationSeconds,
        totalQuestions: exam.questions.length,
        maxScore: Number(
          (exam.questions.length * exam.marksPerCorrect).toFixed(2)
        ),
        answers: {
          create: exam.questions.map((eq) => ({
            questionId: eq.questionId,
            status: "NOT_VISITED",
          })),
        },
      },
    });

    return { ok: true, attemptId: attempt.id, resumed: false };
  } catch (err: unknown) {
    if (isPrismaUniqueConstraintError(err) && cleanRequestId) {
      const winner = await resolveByClientRequestId(
        session.userId,
        exam.id,
        cleanRequestId
      );
      if (winner) {
        return winner;
      }
    }
    throw err;
  }
}

export async function pauseAttemptForSession(
  session: VerifiedSession,
  attemptId: string,
  body: {
    currentQuestionIndex?: number;
    remainingSeconds?: number;
    preferredLang?: string;
    answers?: AnswerSnapshotInput[];
  },
  allowPauseResume: boolean
): Promise<
  | { ok: true; alreadyPaused?: boolean; isPaused?: boolean; remainingSeconds?: number }
  | { ok: false; status: number; error: string }
> {
  if (!allowPauseResume && session.role !== "OWNER") {
    return {
      ok: false,
      status: 403,
      error: "Pause & Resume is disabled in Security Settings.",
    };
  }

  const attempt = await prisma.testAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: { select: { durationMinutes: true } },
      answers: true,
    },
  });

  if (!attempt) return { ok: false, status: 404, error: "Attempt not found" };
  if (attempt.userId !== session.userId) {
    return {
      ok: false,
      status: 403,
      error: "Forbidden: Cannot pause another user's attempt",
    };
  }
  if (attempt.status !== "IN_PROGRESS") {
    return { ok: false, status: 409, error: "Attempt is already completed" };
  }
  if (attempt.isPaused) {
    return { ok: true, alreadyPaused: true };
  }

  const maxAllowedSec = attempt.exam.durationMinutes * 60;
  const serverRemaining = Math.max(
    1,
    Math.floor((attempt.expiresAt.getTime() - Date.now()) / 1000)
  );
  const nextRemaining =
    typeof body.remainingSeconds === "number"
      ? Math.max(1, Math.min(maxAllowedSec, Math.round(body.remainingSeconds)))
      : Math.min(maxAllowedSec, serverRemaining);
  const questionIdx =
    typeof body.currentQuestionIndex === "number"
      ? Math.max(0, body.currentQuestionIndex)
      : attempt.currentQuestionIndex;

  const didPause = await prisma.$transaction(async (tx) => {
    const pausedHeader = await tx.testAttempt.updateMany({
      where: { id: attemptId, status: "IN_PROGRESS", isPaused: false },
      data: {
        isPaused: true,
        pausedAt: new Date(),
        pauseCount: { increment: 1 },
        remainingSeconds: nextRemaining,
        currentQuestionIndex: questionIdx,
        ...(body.preferredLang ? { preferredLang: body.preferredLang } : {}),
      },
    });
    if (pausedHeader.count === 0) {
      return false;
    }

    if (Array.isArray(body.answers) && body.answers.length > 0) {
      const existingMap = new Map(attempt.answers.map((a) => [a.questionId, a]));
      const missingAnswers: Array<{
        attemptId: string;
        questionId: string;
        selectedOption: number | null;
        status: string;
        timeSpentSeconds: number;
      }> = [];
      const changedUpdates: AnswerSnapshotInput[] = [];

      for (const ans of body.answers) {
        if (!ans.questionId) continue;
        const existing = existingMap.get(ans.questionId);
        if (!existing) {
          missingAnswers.push({
            attemptId,
            questionId: ans.questionId,
            selectedOption: ans.selectedOption,
            status: ans.status,
            timeSpentSeconds: ans.timeSpentSeconds ?? 0,
          });
        } else if (
          existing.selectedOption !== ans.selectedOption ||
          existing.status !== ans.status ||
          (typeof ans.timeSpentSeconds === "number" &&
            existing.timeSpentSeconds !== ans.timeSpentSeconds)
        ) {
          changedUpdates.push(ans);
        }
      }

      if (missingAnswers.length > 0) {
        await tx.attemptAnswer.createMany({ data: missingAnswers });
      }

      for (let idx = 0; idx < changedUpdates.length; idx += 10) {
        const chunk = changedUpdates.slice(idx, idx + 10);
        await Promise.all(
          chunk.map((ans) =>
            tx.attemptAnswer.update({
              where: {
                attemptId_questionId: {
                  attemptId,
                  questionId: ans.questionId,
                },
              },
              data: {
                selectedOption: ans.selectedOption,
                status: ans.status,
                ...(typeof ans.timeSpentSeconds === "number"
                  ? { timeSpentSeconds: ans.timeSpentSeconds }
                  : {}),
              },
            })
          )
        );
      }
    }

    await tx.attemptPauseEvent.create({
      data: {
        attemptId,
        userId: session.userId,
        accountRole: session.role,
        action: "PAUSE",
        questionIndex: questionIdx,
        remainingSeconds: nextRemaining,
      },
    });
    return true;
  }, ATTEMPT_TX_OPTIONS);

  if (!didPause) {
    return { ok: true, alreadyPaused: true };
  }

  return { ok: true, isPaused: true, remainingSeconds: nextRemaining };
}

export async function submitAttemptForSession(
  session: VerifiedSession,
  attemptId: string,
  body: { answers?: AnswerSnapshotInput[] }
): Promise<
  | {
      ok: true;
      attemptId: string;
      alreadySubmitted?: boolean;
      score?: number;
      maxScore?: number;
      percentage?: number;
    }
  | { ok: false; status: number; error: string }
> {
  const attempt = await prisma.testAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: {
        include: {
          questions: {
            include: { question: true },
            orderBy: { orderIndex: "asc" },
          },
        },
      },
      answers: true,
    },
  });

  if (!attempt) return { ok: false, status: 404, error: "Attempt not found" };
  if (attempt.userId !== session.userId) {
    return {
      ok: false,
      status: 403,
      error: "Forbidden: Cannot submit another user's attempt",
    };
  }
  if (attempt.status === "COMPLETED") {
    return { ok: true, attemptId: attempt.id, alreadySubmitted: true };
  }

  const incomingMap = new Map(
    (body.answers || []).map((a) => [a.questionId, a])
  );
  const existingMap = new Map<string, ExistingAnswerRow>(
    attempt.answers.map((a) => [a.questionId, a])
  );

  const itemsToEval = attempt.exam.questions.map((eq) => {
    const incoming = incomingMap.get(eq.questionId);
    const existing = existingMap.get(eq.questionId);
    const selectedOption =
      incoming !== undefined
        ? incoming.selectedOption
        : existing?.selectedOption ?? null;
    return {
      questionId: eq.questionId,
      subject: eq.question.subject,
      sectionName: eq.sectionName,
      correctOption: eq.question.correctOption,
      selectedOption,
      status: incoming?.status ?? existing?.status ?? "NOT_VISITED",
      timeSpentSeconds:
        incoming?.timeSpentSeconds ?? existing?.timeSpentSeconds ?? 0,
    };
  });

  const evalResult = evaluateAttempt(
    itemsToEval,
    attempt.exam.marksPerCorrect,
    attempt.exam.negativeMarks
  );

  const totalAllowedSec = attempt.exam.durationMinutes * 60;
  const elapsedSeconds = Math.min(
    totalAllowedSec,
    Math.max(1, Math.round((Date.now() - attempt.startedAt.getTime()) / 1000))
  );

  const didSubmit = await prisma.$transaction(async (tx) => {
    const submittedHeader = await tx.testAttempt.updateMany({
      where: { id: attemptId, status: "IN_PROGRESS" },
      data: {
        status: "COMPLETED",
        isPaused: false,
        pausedAt: null,
        submittedAt: new Date(),
        timeSpentSeconds: elapsedSeconds,
        remainingSeconds: Math.max(0, totalAllowedSec - elapsedSeconds),
        totalQuestions: evalResult.totalQuestions,
        correctCount: evalResult.correctCount,
        incorrectCount: evalResult.incorrectCount,
        unattemptedCount: evalResult.unattemptedCount,
        score: evalResult.score,
        maxScore: evalResult.maxScore,
        percentage: evalResult.percentage,
        sectionBreakdown: JSON.stringify(evalResult.sectionBreakdown),
      },
    });

    if (submittedHeader.count === 0) {
      return false;
    }

    const missingAnswers: Array<{
      attemptId: string;
      questionId: string;
      selectedOption: number | null;
      status: string;
      isCorrect: boolean | null;
      timeSpentSeconds: number;
    }> = [];
    const changedUpdates: Array<{
      questionId: string;
      selectedOption: number | null;
      status: string;
      isCorrect: boolean | null;
      timeSpentSeconds: number;
    }> = [];

    for (let i = 0; i < itemsToEval.length; i++) {
      const item = itemsToEval[i];
      const res = evalResult.itemResults[i];
      const existing = existingMap.get(item.questionId);
      if (!existing) {
        missingAnswers.push({
          attemptId,
          questionId: item.questionId,
          selectedOption: item.selectedOption,
          status: item.status,
          isCorrect: res.isCorrect,
          timeSpentSeconds: item.timeSpentSeconds,
        });
      } else if (
        existing.selectedOption !== item.selectedOption ||
        existing.status !== item.status ||
        existing.isCorrect !== res.isCorrect ||
        existing.timeSpentSeconds !== item.timeSpentSeconds
      ) {
        changedUpdates.push({
          questionId: item.questionId,
          selectedOption: item.selectedOption,
          status: item.status,
          isCorrect: res.isCorrect,
          timeSpentSeconds: item.timeSpentSeconds,
        });
      }
    }

    if (missingAnswers.length > 0) {
      await tx.attemptAnswer.createMany({ data: missingAnswers });
    }

    for (let idx = 0; idx < changedUpdates.length; idx += 10) {
      const chunk = changedUpdates.slice(idx, idx + 10);
      await Promise.all(
        chunk.map((u) =>
          tx.attemptAnswer.update({
            where: {
              attemptId_questionId: {
                attemptId,
                questionId: u.questionId,
              },
            },
            data: {
              selectedOption: u.selectedOption,
              status: u.status,
              isCorrect: u.isCorrect,
              timeSpentSeconds: u.timeSpentSeconds,
            },
          })
        )
      );
    }

    return true;
  }, ATTEMPT_TX_OPTIONS);

  if (!didSubmit) {
    return { ok: true, attemptId, alreadySubmitted: true };
  }

  return {
    ok: true,
    attemptId,
    score: evalResult.score,
    maxScore: evalResult.maxScore,
    percentage: evalResult.percentage,
  };
}
