import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnerSession } from "@/lib/rbac";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  let body: { reason?: string } = {};
  try {
    body = await request.json();
  } catch {}

  const row = await prisma.examPublicationRequest.findUnique({ where: { id } });
  if (!row) {
    return NextResponse.json({ error: "Package not found" }, { status: 404 });
  }
  if (row.status === "PUBLISHED") {
    return NextResponse.json(
      { error: "Already published packages cannot be rejected." },
      { status: 409 }
    );
  }

  const updated = await prisma.examPublicationRequest.update({
    where: { id },
    data: {
      status: "REJECTED",
      approvedBy: auth.session.username,
      approvedAt: new Date(),
      errorMessage: body.reason?.trim() || "Rejected by Production Owner.",
    },
  });

  return NextResponse.json({ ok: true, status: updated.status });
}
