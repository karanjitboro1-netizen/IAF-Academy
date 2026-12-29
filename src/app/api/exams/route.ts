import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getServerSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const subject = searchParams.get("subject");
  const track = searchParams.get("track");

  const [exams, sectionGroups] = await Promise.all([
    prisma.exam.findMany({
      where: {
        isPublished: true,
        ...(type ? { type } : {}),
        ...(subject ? { subjectFilter: subject } : {}),
        ...(track ? { examTrack: track } : {}),
      },
      select: {
        id: true,
        titleEn: true,
        titleHi: true,
        descriptionEn: true,
        descriptionHi: true,
        type: true,
        subjectFilter: true,
        examTrack: true,
        difficulty: true,
        durationMinutes: true,
        marksPerCorrect: true,
        negativeMarks: true,
        scheduledDate: true,
        _count: { select: { questions: true } },
        attempts: {
          where: { userId: session.userId },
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
      orderBy: [{ type: "asc" }, { scheduledDate: "desc" }, { createdAt: "desc" }],
    }),
    prisma.examQuestion.groupBy({
      by: ["examId", "sectionName"],
    }),
  ]);

  const sectionsByExam = new Map<string, string[]>();
  for (const g of sectionGroups) {
    const arr = sectionsByExam.get(g.examId) || [];
    arr.push(g.sectionName);
    sectionsByExam.set(g.examId, arr);
  }

  const payload = exams.map((exam) => {
    const sections = sectionsByExam.get(exam.id) || [];
    const latestAttempt = exam.attempts[0];

const inProgress =
  latestAttempt?.status === "IN_PROGRESS" ? latestAttempt : null;

const completed = exam.attempts.filter(
  (a) => a.status === "COMPLETED"
);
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
      questionCount: exam._count.questions,
      sections,
      inProgressAttemptId: inProgress?.id ?? null,
      attemptCount: completed.length,
      latestCompleted: completed[0] ?? null,
      bestPercentage: bestAttempt?.percentage ?? null,
    };
  });

  return NextResponse.json(
    { exams: payload },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
      },
    }
  );
}
