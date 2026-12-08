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

  const updated = await prisma.exam.update({
    where: { id },
    data: {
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
    },
  });

  return NextResponse.json({ ok: true, exam: updated });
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
  await prisma.exam.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
