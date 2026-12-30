import { NextResponse } from "next/server";
import { triggerAutoSync } from "@/lib/content-sync";
import { requireOwnerSession } from "@/lib/rbac";
import { prisma } from "@/lib/db";

type RankBody = {
  rankEn?: unknown;
  rankHi?: unknown;
  category?: unknown;
  equivalentEn?: unknown;
  sortOrder?: unknown;
  isActive?: unknown;
};

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;

  let body: RankBody;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  for (const field of ["rankEn", "rankHi", "equivalentEn"] as const) {
    const value = body[field];
    if (
      value !== undefined &&
      (typeof value !== "string" || !value.trim() || value.length > 500)
    ) {
      return NextResponse.json({ error: `Invalid ${field}.` }, { status: 400 });
    }
  }

  if (
    body.category !== undefined &&
    body.category !== "Officer" &&
    body.category !== "Airman"
  ) {
    return NextResponse.json(
      { error: "Category must be Officer or Airman." },
      { status: 400 }
    );
  }

  if (
    body.sortOrder !== undefined &&
    (!Number.isInteger(body.sortOrder) ||
      (body.sortOrder as number) < 0 ||
      (body.sortOrder as number) > 100000)
  ) {
    return NextResponse.json({ error: "Invalid sortOrder." }, { status: 400 });
  }

  if (body.isActive !== undefined && typeof body.isActive !== "boolean") {
    return NextResponse.json({ error: "Invalid isActive." }, { status: 400 });
  }

  const data = {
    ...(typeof body.rankEn === "string" ? { rankEn: body.rankEn.trim() } : {}),
    ...(typeof body.rankHi === "string" ? { rankHi: body.rankHi.trim() } : {}),
    ...(typeof body.category === "string" ? { category: body.category } : {}),
    ...(typeof body.equivalentEn === "string"
      ? { equivalentEn: body.equivalentEn.trim() }
      : {}),
    ...(typeof body.sortOrder === "number" ? { sortOrder: body.sortOrder } : {}),
    ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
  };

  if (Object.keys(data).length === 0) {
    return NextResponse.json(
      { error: "No valid fields supplied." },
      { status: 400 }
    );
  }

  try {
    const item = await prisma.iafRank.update({ where: { id }, data });
    const sync = await triggerAutoSync({
      entityType: "RANK",
      entityIds: [item.id],
      actor: auth.session,
      request,
    });
    return NextResponse.json({ ok: true, item, sync });
  } catch {
    return NextResponse.json({ error: "IAF Rank not found." }, { status: 404 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;

  try {
    await prisma.iafRank.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "IAF Rank not found." }, { status: 404 });
  }
}