import { randomUUID } from "node:crypto";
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

const TEXT_FIELDS = ["rankEn", "rankHi", "equivalentEn"] as const;

function validateBody(body: RankBody, requireAll: boolean) {
  for (const field of TEXT_FIELDS) {
    const value = body[field];

    if (
      (requireAll || value !== undefined) &&
      (typeof value !== "string" || !value.trim() || value.length > 500)
    ) {
      return `Invalid or missing ${field}.`;
    }
  }

  if (
    (requireAll || body.category !== undefined) &&
    body.category !== "Officer" &&
    body.category !== "Airman"
  ) {
    return "Category must be Officer or Airman.";
  }

  if (
    body.sortOrder !== undefined &&
    (!Number.isInteger(body.sortOrder) ||
      (body.sortOrder as number) < 0 ||
      (body.sortOrder as number) > 100000)
  ) {
    return "Invalid sortOrder.";
  }

  if (body.isActive !== undefined && typeof body.isActive !== "boolean") {
    return "Invalid isActive.";
  }

  return null;
}

export async function GET() {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const items = await prisma.iafRank.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  let body: RankBody;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const validationError = validateBody(body, true);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const item = await prisma.iafRank.create({
    data: {
      key: `rank-${randomUUID()}`,
      rankEn: (body.rankEn as string).trim(),
      rankHi: (body.rankHi as string).trim(),
      category: body.category as string,
      equivalentEn: (body.equivalentEn as string).trim(),
      sortOrder: typeof body.sortOrder === "number" ? body.sortOrder : 0,
      isActive: typeof body.isActive === "boolean" ? body.isActive : true,
    },
  });

  const sync = await triggerAutoSync({
    entityType: "RANK",
    entityIds: [item.id],
    actor: auth.session,
    request,
  });

  return NextResponse.json({ ok: true, item, sync }, { status: 201 });
}