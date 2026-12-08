import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session || session.role !== "MENTOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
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
    },
  });

  return NextResponse.json({ ok: true, question: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session || session.role !== "MENTOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  await prisma.question.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
