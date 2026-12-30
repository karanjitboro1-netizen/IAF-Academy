import { NextResponse } from "next/server";
import { requireAdminOrMentorPermission } from "@/lib/rbac";
import { prisma } from "@/lib/db";
import { safeParseOptions } from "@/lib/constants";
import { validateExplanationImage } from "@/lib/exam-validation";
import { triggerAutoSync } from "@/lib/content-sync";

interface QuestionInput {
  subject: string;
  topic: string;
  difficulty?: string;
  examTrack?: string;
  questionEn: string;
  questionHi?: string;
  optionsEn: string[];
  optionsHi?: string[];
  correctOption: number;
  explanationEn?: string;
  explanationHi?: string;
  explanationImage?: string | null;
}

function validateQuestion(q: QuestionInput): string | null {
  if (!q.subject || !q.topic || !q.questionEn) {
    return "Subject, topic, and English question text are required.";
  }
  if (!Array.isArray(q.optionsEn) || q.optionsEn.length !== 4 || q.optionsEn.some((o) => !String(o).trim())) {
    return "Exactly 4 non-empty English options are required.";
  }
  if (
    typeof q.correctOption !== "number" ||
    q.correctOption < 0 ||
    q.correctOption > 3
  ) {
    return "correctOption must be 0, 1, 2, or 3.";
  }
  return validateExplanationImage(q.explanationImage);
}

export async function GET(request: Request) {
  const auth = await requireAdminOrMentorPermission("canManageQuestions");
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const subject = searchParams.get("subject");
  const difficulty = searchParams.get("difficulty");
  const search = searchParams.get("q")?.trim();

  const questions = await prisma.question.findMany({
    where: {
      ...(subject ? { subject } : {}),
      ...(difficulty ? { difficulty } : {}),
      ...(search
        ? {
            OR: [
              { questionEn: { contains: search } },
              { questionHi: { contains: search } },
              { topic: { contains: search } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    questions: questions.map((q) => ({
      ...q,
      optionsEn: safeParseOptions(q.optionsEn),
      optionsHi: safeParseOptions(q.optionsHi),
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminOrMentorPermission("canManageQuestions");
  if (auth.error) return auth.error;

  let body: { question?: QuestionInput; questions?: QuestionInput[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const list = body.questions
    ? body.questions
    : body.question
    ? [body.question]
    : [];

  if (list.length === 0) {
    return NextResponse.json(
      { error: "Provide question or questions array" },
      { status: 400 }
    );
  }

  for (let i = 0; i < list.length; i++) {
    const err = validateQuestion(list[i]);
    if (err) {
      return NextResponse.json(
        { error: `Item #${i + 1}: ${err}` },
        { status: 400 }
      );
    }
  }

  const created = await prisma.$transaction(
    list.map((q) =>
      prisma.question.create({
        data: {
          subject: q.subject,
          topic: q.topic.trim(),
          difficulty: q.difficulty || "LEVEL_1",
          examTrack: q.examTrack || "FOUNDATION_6_9",
          questionEn: q.questionEn.trim(),
          questionHi: (q.questionHi || q.questionEn).trim(),
          optionsEn: JSON.stringify(q.optionsEn.map((o) => String(o).trim())),
          optionsHi: JSON.stringify(
            (q.optionsHi && q.optionsHi.length === 4
              ? q.optionsHi
              : q.optionsEn
            ).map((o, idx) => String(o || q.optionsEn[idx]).trim())
          ),
          correctOption: q.correctOption,
          explanationEn: (q.explanationEn || "").trim(),
          explanationHi: (q.explanationHi || q.explanationEn || "").trim(),
          explanationImage: q.explanationImage?.trim() || null,
        },
      })
    )
  );

  return NextResponse.json({
    ok: true,
    count: created.length,
    questionIds: created.map((q) => q.id),
    sync: await triggerAutoSync({
      entityType: "QUESTION",
      entityIds: created.map((q) => q.id),
      actor: auth.session,
      request,
    }),
  });
}
