import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSecuritySettings, requireAuthenticated } from "@/lib/rbac";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticated();
  if (auth.error) return auth.error;

  const { session } = auth;
  const security = await getSecuritySettings();
  if (!security.allowPauseResume && session.role !== "OWNER") {
    return NextResponse.json(
      { error: "Pause & Resume is disabled in Security Settings." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  let body: {
    currentQuestionIndex?: number;
    remainingSeconds?: number;
    preferredLang?: string;
    answers?: Array<{
      questionId: string;
      selectedOption: number | null;
      status: string;
      timeSpentSeconds?: number;
    }>;
  } = {};

  try {
    body = await request.json();
  } catch {
    // allow empty body
  }

  const attempt = await prisma.testAttempt.findUnique({
    where: { id },
    include: { exam: { select: { durationMinutes: true } } },
  });

  if (!attempt) {
    return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  }

  if (attempt.userId !== session.userId) {
    return NextResponse.json(
      { error: "Forbidden: Cannot pause another user's attempt" },
      { status: 403 }
    );
  }

  if (attempt.status !== "IN_PROGRESS") {
    return NextResponse.json(
      { error: "Attempt is already completed" },
      { status: 409 }
    );
  }

  if (attempt.isPaused) {
    return NextResponse.json({ ok: true, alreadyPaused: true });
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

  await prisma.$transaction(async (tx) => {
    if (Array.isArray(body.answers)) {
      for (const ans of body.answers) {
        if (!ans.questionId) continue;
        await tx.attemptAnswer.upsert({
          where: {
            attemptId_questionId: {
              attemptId: id,
              questionId: ans.questionId,
            },
          },
          update: {
            selectedOption: ans.selectedOption,
            status: ans.status,
            ...(typeof ans.timeSpentSeconds === "number"
              ? { timeSpentSeconds: ans.timeSpentSeconds }
              : {}),
          },
          create: {
            attemptId: id,
            questionId: ans.questionId,
            selectedOption: ans.selectedOption,
            status: ans.status,
            timeSpentSeconds: ans.timeSpentSeconds ?? 0,
          },
        });
      }
    }

    await tx.testAttempt.update({
      where: { id },
      data: {
        isPaused: true,
        pausedAt: new Date(),
        pauseCount: { increment: 1 },
        remainingSeconds: nextRemaining,
        currentQuestionIndex: questionIdx,
        ...(body.preferredLang ? { preferredLang: body.preferredLang } : {}),
      },
    });

    await tx.attemptPauseEvent.create({
      data: {
        attemptId: id,
        userId: session.userId,
        accountRole: session.role,
        action: "PAUSE",
        questionIndex: questionIdx,
        remainingSeconds: nextRemaining,
      },
    });
  });

  return NextResponse.json({
    ok: true,
    isPaused: true,
    remainingSeconds: nextRemaining,
  });
}
