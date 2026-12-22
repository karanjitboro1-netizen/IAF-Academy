import { NextResponse } from "next/server";
import { safeParseOptions } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { validateExamPackage } from "@/lib/exam-validation";
import { requireAdminOrMentorPermission } from "@/lib/rbac";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminOrMentorPermission([
    "canCreateExams",
    "canEditExams",
    "canPublishExams",
    "canDeleteExams",
  ]);
  if (auth.error) return auth.error;

  const { id } = await context.params;

  const exam = await prisma.exam.findUnique({
    where: { id },
    include: {
      questions: {
        include: { question: true },
        orderBy: { orderIndex: "asc" },
      },
      _count: { select: { attempts: true } },
    },
  });

  if (!exam) {
    return NextResponse.json({ error: "Exam not found" }, { status: 404 });
  }

  const formattedQuestions = exam.questions.map((eq, index) => ({
    index,
    questionId: eq.questionId,
    sectionName: eq.sectionName,
    orderIndex: eq.orderIndex,
    subject: eq.question.subject,
    topic: eq.question.topic,
    difficulty: eq.question.difficulty,
    examTrack: eq.question.examTrack,
    questionEn: eq.question.questionEn,
    questionHi: eq.question.questionHi,
    optionsEn: safeParseOptions(eq.question.optionsEn),
    optionsHi: safeParseOptions(eq.question.optionsHi),
    correctOption: eq.question.correctOption,
    explanationEn: eq.question.explanationEn,
    explanationHi: eq.question.explanationHi,
    explanationImage: eq.question.explanationImage,
  }));

  const validation = validateExamPackage({
    titleEn: exam.titleEn,
    titleHi: exam.titleHi,
    type: exam.type,
    examTrack: exam.examTrack,
    difficulty: exam.difficulty,
    durationMinutes: exam.durationMinutes,
    marksPerCorrect: exam.marksPerCorrect,
    negativeMarks: exam.negativeMarks,
    questions: formattedQuestions,
  });

  return NextResponse.json({
    exam: {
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
      isPublished: exam.isPublished,
      attemptCount: exam._count.attempts,
    },
    questions: formattedQuestions,
    validation,
  });
}
