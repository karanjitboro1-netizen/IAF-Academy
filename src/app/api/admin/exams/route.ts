import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getServerSession();
  if (!session || session.role !== "MENTOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const exams = await prisma.exam.findMany({
    include: {
      _count: { select: { questions: true, attempts: true } },
    },
    orderBy: [{ createdAt: "desc" }],
  });

  return NextResponse.json({ exams });
}

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session || session.role !== "MENTOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: {
    titleEn?: string;
    titleHi?: string;
    descriptionEn?: string;
    descriptionHi?: string;
    type?: string;
    subjectFilter?: string | null;
    selectedSubjects?: string[];
    examTrack?: string;
    difficulty?: string;
    durationMinutes?: number;
    marksPerCorrect?: number;
    negativeMarks?: number;
    scheduledDate?: string | null;
    questionIds?: string[];
    autoPickCount?: number;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.titleEn?.trim()) {
    return NextResponse.json(
      { error: "English title is required" },
      { status: 400 }
    );
  }

  let selectedQuestions: Array<{ id: string; subject: string }> = [];

  if (Array.isArray(body.questionIds) && body.questionIds.length > 0) {
    const qs = await prisma.question.findMany({
      where: { id: { in: body.questionIds } },
      select: { id: true, subject: true },
    });
    selectedQuestions = qs;
  } else {
    const count = Math.min(80, Math.max(5, Number(body.autoPickCount || 15)));
    const subjectList =
      Array.isArray(body.selectedSubjects) && body.selectedSubjects.length > 0
        ? body.selectedSubjects
        : body.subjectFilter
        ? [body.subjectFilter]
        : [];

    const baseWhere = {
      isActive: true,
      ...(subjectList.length > 0 ? { subject: { in: subjectList } } : {}),
      ...(body.difficulty && body.difficulty !== "PROGRESSIVE"
        ? { difficulty: body.difficulty }
        : {}),
      ...(body.examTrack ? { examTrack: body.examTrack } : {}),
    };

    const pool = await prisma.question.findMany({
      where: baseWhere,
      select: { id: true, subject: true, difficulty: true },
      orderBy: [{ difficulty: "asc" }, { createdAt: "desc" }],
    });

    // Fallback if strict examTrack/difficulty filter yields too few questions
    const finalPool =
      pool.length > 0
        ? pool
        : await prisma.question.findMany({
            where: {
              isActive: true,
              ...(subjectList.length > 0
                ? { subject: { in: subjectList } }
                : {}),
            },
            select: { id: true, subject: true, difficulty: true },
            orderBy: [{ difficulty: "asc" }, { createdAt: "desc" }],
          });

    // Distribute round-robin across subjects so every selected subject (including Hindi) is represented fairly
    const buckets = new Map<string, Array<{ id: string; subject: string }>>();
    for (const q of finalPool) {
      if (!buckets.has(q.subject)) buckets.set(q.subject, []);
      buckets.get(q.subject)!.push({ id: q.id, subject: q.subject });
    }
    const keys = Array.from(buckets.keys());
    const picked: Array<{ id: string; subject: string }> = [];
    let round = 0;
    while (picked.length < count) {
      let addedInRound = false;
      for (const k of keys) {
        const list = buckets.get(k)!;
        if (round < list.length) {
          picked.push(list[round]);
          addedInRound = true;
          if (picked.length >= count) break;
        }
      }
      if (!addedInRound) break;
      round++;
    }
    selectedQuestions = picked;
  }

  if (selectedQuestions.length === 0) {
    return NextResponse.json(
      { error: "No matching questions available in the question bank." },
      { status: 400 }
    );
  }

  const exam = await prisma.exam.create({
    data: {
      titleEn: body.titleEn.trim(),
      titleHi: (body.titleHi || body.titleEn).trim(),
      descriptionEn: (body.descriptionEn || "").trim(),
      descriptionHi: (body.descriptionHi || body.descriptionEn || "").trim(),
      type: body.type || "DAILY",
      subjectFilter: body.subjectFilter || null,
      examTrack: body.examTrack || "FOUNDATION_6_9",
      difficulty: body.difficulty || "PROGRESSIVE",
      durationMinutes: Math.max(5, Number(body.durationMinutes || 20)),
      marksPerCorrect: Math.max(0.5, Number(body.marksPerCorrect ?? 1)),
      negativeMarks: Math.max(0, Number(body.negativeMarks ?? 0)),
      scheduledDate: body.scheduledDate || null,
      isPublished: true,
      questions: {
        create: selectedQuestions.map((q, index) => ({
          questionId: q.id,
          sectionName: q.subject,
          orderIndex: index,
        })),
      },
    },
    include: {
      _count: { select: { questions: true } },
    },
  });

  return NextResponse.json({ ok: true, exam });
}
