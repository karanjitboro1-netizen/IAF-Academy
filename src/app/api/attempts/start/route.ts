import { NextResponse } from "next/server";
import { getMentorPermissionsForUser } from "@/lib/accounts";
import { prisma } from "@/lib/db";
import { evaluateAttempt } from "@/lib/evaluator";
import { requireAuthenticated } from "@/lib/rbac";

export async function POST(request: Request) {
  const auth = await requireAuthenticated();
  if (auth.error) return auth.error;

  const { session } = auth;
  if (session.role === "MENTOR") {
    const permissions = await getMentorPermissionsForUser(session.userId);
    if (!permissions.canTakeExams) {
      return NextResponse.json(
        { error: "Forbidden: Mentor exam taking is disabled by Owner." },
        { status: 403 }
      );
    }
  }

  let body: { examId?: string; forceNew?: boolean; preferredLang?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.examId) {
    return NextResponse.json({ error: "examId is required" }, { status: 400 });
  }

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
    return NextResponse.json(
      { error: "Examination not found or has no questions" },
      { status: 404 }
    );
  }

  // Strictly scope attempt lookup to the authenticated userId (prevents Cadet/Mentor mixing)
  const latestAttempt = await prisma.testAttempt.findFirst({
    where: { examId: exam.id, userId: session.userId },
    include: { answers: true },
    orderBy: { startedAt: "desc" },
  });

  if (latestAttempt?.status === "IN_PROGRESS") {
    if (latestAttempt.isPaused && !body.forceNew) {
      const resumeRemaining = Math.max(
        1,
        latestAttempt.remainingSeconds || exam.durationMinutes * 60
      );
      await prisma.$transaction([
        prisma.testAttempt.update({
          where: { id: latestAttempt.id },
          data: {
            isPaused: false,
            pausedAt: null,
            expiresAt: new Date(Date.now() + resumeRemaining * 1000),
          },
        }),
        prisma.attemptPauseEvent.create({
          data: {
            attemptId: latestAttempt.id,
            userId: session.userId,
            accountRole: session.role,
            action: "RESUME",
            questionIndex: latestAttempt.currentQuestionIndex,
            remainingSeconds: resumeRemaining,
          },
        }),
      ]);

      return NextResponse.json({
        attemptId: latestAttempt.id,
        resumed: true,
      });
    }

    const isExpired =
      !latestAttempt.isPaused &&
      Date.now() >= latestAttempt.expiresAt.getTime();

    if (!isExpired && !body.forceNew) {
      return NextResponse.json({
        attemptId: latestAttempt.id,
        resumed: true,
      });
    }

    // Finalize previous expired or superseded attempt cleanly
    const answerMap = new Map(
      latestAttempt.answers.map((a) => [a.questionId, a])
    );

    const evalResult = evaluateAttempt(
      exam.questions.map((eq) => ({
        questionId: eq.questionId,
        subject: eq.question.subject,
        sectionName: eq.sectionName,
        correctOption: eq.question.correctOption,
        selectedOption: answerMap.get(eq.questionId)?.selectedOption ?? null,
      })),
      exam.marksPerCorrect,
      exam.negativeMarks
    );

    await prisma.$transaction(async (tx) => {
      for (const r of evalResult.itemResults) {
        await tx.attemptAnswer.updateMany({
          where: {
            attemptId: latestAttempt.id,
            questionId: r.questionId,
          },
          data: { isCorrect: r.isCorrect },
        });
      }

      await tx.testAttempt.update({
        where: { id: latestAttempt.id },
        data: {
          status: "COMPLETED",
          isPaused: false,
          pausedAt: null,
          submittedAt: new Date(),
          remainingSeconds: 0,
          timeSpentSeconds: exam.durationMinutes * 60,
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
    });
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

  const attempt = await prisma.testAttempt.create({
    data: {
      examId: exam.id,
      userId: session.userId,
      accountRole: session.role,
      candidateName: candidateDisplayName,
      status: "IN_PROGRESS",
      preferredLang,
      startedAt: now,
      expiresAt,
      remainingSeconds: durationSeconds,
      totalQuestions: exam.questions.length,
      maxScore: Number((exam.questions.length * exam.marksPerCorrect).toFixed(2)),
      answers: {
        create: exam.questions.map((eq) => ({
          questionId: eq.questionId,
          status: "NOT_VISITED",
        })),
      },
    },
  });

  return NextResponse.json({ attemptId: attempt.id, resumed: false });
}
