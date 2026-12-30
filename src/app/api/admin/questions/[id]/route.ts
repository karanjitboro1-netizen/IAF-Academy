import { NextResponse } from "next/server";
import { requireAdminOrMentorPermission } from "@/lib/rbac";
import { validateExplanationImage } from "@/lib/exam-validation";
import { triggerAutoSync } from "@/lib/content-sync";
import { prisma } from "@/lib/db";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminOrMentorPermission("canManageQuestions");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (typeof body.explanationImage === "string") {
    const imgErr = validateExplanationImage(body.explanationImage);
    if (imgErr) {
      return NextResponse.json({ error: imgErr }, { status: 400 });
    }
  }

  const updated = await prisma.question.update({
    where: { id },
    data: {
      ...(typeof body.subject === "string" ? { subject: body.subject } : {}),
      ...(typeof body.topic === "string" ? { topic: body.topic } : {}),
      ...(typeof body.difficulty === "string"
        ? { difficulty: body.difficulty }
        : {}),
      ...(typeof body.examTrack === "string"
        ? { examTrack: body.examTrack }
        : {}),
      ...(typeof body.questionEn === "string"
        ? { questionEn: body.questionEn }
        : {}),
      ...(typeof body.questionHi === "string"
        ? { questionHi: body.questionHi }
        : {}),
      ...(Array.isArray(body.optionsEn)
        ? { optionsEn: JSON.stringify(body.optionsEn) }
        : {}),
      ...(Array.isArray(body.optionsHi)
        ? { optionsHi: JSON.stringify(body.optionsHi) }
        : {}),
      ...(typeof body.correctOption === "number"
        ? { correctOption: body.correctOption }
        : {}),
      ...(typeof body.explanationEn === "string"
        ? { explanationEn: body.explanationEn }
        : {}),
      ...(typeof body.explanationHi === "string"
        ? { explanationHi: body.explanationHi }
        : {}),
      ...(body.explanationImage === null
        ? { explanationImage: null }
        : typeof body.explanationImage === "string"
        ? { explanationImage: body.explanationImage.trim() || null }
        : {}),
    },
  });

  const sync = await triggerAutoSync({
    entityType: "QUESTION",
    entityIds: [updated.id],
    actor: auth.session,
    request,
  });

  return NextResponse.json({ ok: true, question: updated, sync });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminOrMentorPermission("canManageQuestions");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  await prisma.question.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
