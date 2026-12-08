import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const subject = searchParams.get("subject");
  const track = searchParams.get("track");

  const exams = await prisma.exam.findMany({
    where: {
      isPublished: true,
      ...(type ? { type } : {}),
      ...(subject ? { subjectFilter: subject } : {}),
      ...(track ? { examTrack: track } : {}),
    },
    include: {
      questions: {
        select: { sectionName: true },
        orderBy: { orderIndex: "asc" },
      },
      attempts: {
        orderBy: { startedAt: "desc" },
        select: {
          id: true,
          status: true,
          score: true,
          maxScore: true,
          percentage: true,
          submittedAt: true,
          startedAt: true,
        },
      },
    },
    orderBy: [{ type: "asc" }, { scheduledDate: "desc" }, { createdAt: "asc" }],
  });

  const payload = exams.map((exam) => {
    const sections = Array.from(
      new Set(exam.questions.map((q) => q.sectionName))
    );
    const inProgress = exam.attempts.find((a) => a.status === "IN_PROGRESS");
    const completed = exam.attempts.filter((a) => a.status === "COMPLETED");
    const bestAttempt =
      completed.length > 0
        ? completed.reduce((best, cur) =>
            cur.percentage > best.percentage ? cur : best
          )
        : null;

    return {
      id: exam.id,
      titleEn: exam.titleEn,
      titleHi: exam.titleHi,
      descriptionEn: exam.descriptionEn,
      descriptionHi: exam.descriptionHi,
      type: exam.type,
      subjectFilter: exam.subjectFilter,
      examTrack: exam.examTrack,
      difficulty: exam.difficulty,
      durationMinutes: exam.durationMinutes,
      marksPerCorrect: exam.marksPerCorrect,
      negativeMarks: exam.negativeMarks,
      scheduledDate: exam.scheduledDate,
      questionCount: exam.questions.length,
      sections,
      inProgressAttemptId: inProgress?.id ?? null,
      attemptCount: completed.length,
      latestCompleted: completed[0] ?? null,
      bestPercentage: bestAttempt?.percentage ?? null,
    };
  });

  return NextResponse.json({ exams: payload });
}
