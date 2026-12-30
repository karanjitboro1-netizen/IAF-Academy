import { NextResponse } from "next/server";
import { triggerAutoSync } from "@/lib/content-sync";
import { bumpCatalogVersion } from "@/lib/exam-sync";
import { sendExamPublishedNotifications } from "@/lib/push";
import {
  getSecuritySettings,
  requireAdminOrMentorPermission,
} from "@/lib/rbac";
import { prisma } from "@/lib/db";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminOrMentorPermission([
    "canEditExams",
    "canPublishExams",
  ]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const wantsPublishChange = typeof body.isPublished === "boolean";
  const wantsDetailChange =
    typeof body.titleEn === "string" ||
    typeof body.titleHi === "string" ||
    typeof body.descriptionEn === "string" ||
    typeof body.descriptionHi === "string" ||
    typeof body.type === "string" ||
    body.subjectFilter !== undefined ||
    typeof body.examTrack === "string" ||
    typeof body.difficulty === "string" ||
    typeof body.durationMinutes === "number" ||
    typeof body.marksPerCorrect === "number" ||
    typeof body.negativeMarks === "number" ||
    typeof body.scheduledDate === "string" ||
    body.scheduledDate === null ||
    Array.isArray(body.questionIds);

  if (wantsPublishChange && auth.session.role !== "OWNER") {
    const security = await getSecuritySettings();
    if (!auth.permissions.canPublishExams) {
      return NextResponse.json(
        { error: "Forbidden: Exam publishing permission not granted by Owner." },
        { status: 403 }
      );
    }
    if (body.isPublished === true && security.requireOwnerApprovalToPublish) {
      return NextResponse.json(
        { error: "Forbidden: Security policy requires Owner approval to publish." },
        { status: 403 }
      );
    }
  }

  if (
    wantsDetailChange &&
    auth.session.role !== "OWNER" &&
    !auth.permissions.canEditExams
  ) {
    return NextResponse.json(
      { error: "Forbidden: Exam editing permission not granted by Owner." },
      { status: 403 }
    );
  }

  if (typeof body.titleEn === "string" && !body.titleEn.trim()) {
    return NextResponse.json(
      { error: "English title cannot be empty." },
      { status: 400 }
    );
  }

  if (Array.isArray(body.questionIds) && body.questionIds.length === 0) {
    return NextResponse.json(
      { error: "Examination must have at least 1 question." },
      { status: 400 }
    );
  }

  const previous = await prisma.exam.findUnique({
    where: { id },
    select: { isPublished: true },
  });
  if (!previous) {
    return NextResponse.json({ error: "Exam not found" }, { status: 404 });
  }

  let validatedQuestions: Array<{ id: string; subject: string }> | null = null;
  if (Array.isArray(body.questionIds)) {
    const qIds = body.questionIds.filter((q): q is string => typeof q === "string");
    const dbQs = await prisma.question.findMany({
      where: { id: { in: qIds } },
      select: { id: true, subject: true },
    });
    const mapById = new Map(dbQs.map((q) => [q.id, q]));
    validatedQuestions = qIds
      .map((qid) => mapById.get(qid))
      .filter((x): x is { id: string; subject: string } => Boolean(x));
    if (validatedQuestions.length === 0) {
      return NextResponse.json(
        { error: "No valid questions found for selected IDs." },
        { status: 400 }
      );
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (validatedQuestions) {
      await tx.examQuestion.deleteMany({ where: { examId: id } });
    }

    return tx.exam.update({
      where: { id },
      data: {
        ...(typeof body.titleEn === "string"
          ? { titleEn: body.titleEn.trim() }
          : {}),
        ...(typeof body.titleHi === "string"
          ? { titleHi: body.titleHi.trim() || String(body.titleEn || "").trim() }
          : {}),
        ...(typeof body.descriptionEn === "string"
          ? { descriptionEn: body.descriptionEn.trim() }
          : {}),
        ...(typeof body.descriptionHi === "string"
          ? { descriptionHi: body.descriptionHi.trim() }
          : {}),
        ...(typeof body.type === "string" ? { type: body.type } : {}),
        ...(body.subjectFilter === null || typeof body.subjectFilter === "string"
          ? { subjectFilter: (body.subjectFilter as string | null) || null }
          : {}),
        ...(typeof body.examTrack === "string"
          ? { examTrack: body.examTrack }
          : {}),
        ...(typeof body.difficulty === "string"
          ? { difficulty: body.difficulty }
          : {}),
        ...(typeof body.isPublished === "boolean"
          ? { isPublished: body.isPublished }
          : {}),
        ...(typeof body.durationMinutes === "number"
          ? { durationMinutes: Math.max(5, body.durationMinutes) }
          : {}),
        ...(typeof body.marksPerCorrect === "number"
          ? { marksPerCorrect: Math.max(0.25, body.marksPerCorrect) }
          : {}),
        ...(typeof body.negativeMarks === "number"
          ? { negativeMarks: Math.max(0, body.negativeMarks) }
          : {}),
        ...(typeof body.scheduledDate === "string" || body.scheduledDate === null
          ? { scheduledDate: body.scheduledDate as string | null }
          : {}),
        ...(validatedQuestions
          ? {
              questions: {
                create: validatedQuestions.map((q, index) => ({
                  questionId: q.id,
                  sectionName: q.subject,
                  orderIndex: index,
                })),
              },
            }
          : {}),
      },
      include: {
        _count: { select: { questions: true, attempts: true } },
      },
    });
  });

  if (typeof body.isPublished === "boolean") {
    await bumpCatalogVersion();
    if (body.isPublished && !previous.isPublished) {
      await sendExamPublishedNotifications({
        id: updated.id,
        titleEn: updated.titleEn,
        titleHi: updated.titleHi,
        questionCount: updated._count.questions,
        durationMinutes: updated.durationMinutes,
      }).catch(() => {});
    }
  }

  const sync = await triggerAutoSync({
    entityType: "EXAM",
    entityIds: [updated.id],
    actor: auth.session,
    request,
  });

  return NextResponse.json({ ok: true, exam: updated, sync });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminOrMentorPermission("canDeleteExams");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  await prisma.exam.delete({ where: { id } });
  await bumpCatalogVersion();
  return NextResponse.json({ ok: true });
}
