import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { triggerAutoSync } from "@/lib/content-sync";
import { requireOwnerSession } from "@/lib/rbac";
import { prisma } from "@/lib/db";

const TEXT_FIELDS = [
  "titleEn",
  "titleHi",
  "contentEn",
  "contentHi",
  "sanskritText",
] as const;

type OverviewBody = {
  titleEn?: unknown;
  titleHi?: unknown;
  contentEn?: unknown;
  contentHi?: unknown;
  sanskritText?: unknown;
  sortOrder?: unknown;
  isActive?: unknown;
};

function validateBody(body: OverviewBody, requireAll: boolean) {
  for (const field of TEXT_FIELDS) {
    const value = body[field];

    if (
      (requireAll || value !== undefined) &&
      (typeof value !== "string" ||
        value.length > (field === "sanskritText" ? 2000 : 5000))
    ) {
      return `Invalid ${field}.`;
    }
  }

  for (const field of ["titleEn", "titleHi", "contentEn", "contentHi"] as const) {
    const value = body[field];

    if (
      (requireAll || value !== undefined) &&
      (typeof value !== "string" || !value.trim())
    ) {
      return `${field} is required.`;
    }
  }

  if (
    body.sortOrder !== undefined &&
    (!Number.isInteger(body.sortOrder) ||
      (body.sortOrder as number) < 0 ||
      (body.sortOrder as number) > 100000)
  ) {
    return "Invalid sortOrder.";
  }

  if (
    body.isActive !== undefined &&
    typeof body.isActive !== "boolean"
  ) {
    return "Invalid isActive.";
  }

  return null;
}

export async function GET() {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const items = await prisma.iafOverviewItem.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  let body: OverviewBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const validationError = validateBody(body, true);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const item = await prisma.iafOverviewItem.create({
    data: {
      key: `overview-${randomUUID()}`,
      titleEn: (body.titleEn as string).trim(),
      titleHi: (body.titleHi as string).trim(),
      contentEn: (body.contentEn as string).trim(),
      contentHi: (body.contentHi as string).trim(),
      sanskritText: (body.sanskritText as string).trim(),
      sortOrder: typeof body.sortOrder === "number" ? body.sortOrder : 0,
      isActive: typeof body.isActive === "boolean" ? body.isActive : true,
    },
  });

  const sync = await triggerAutoSync({
    entityType: "MOTTO",
    entityIds: [item.id],
    actor: auth.session,
    request,
  });

  return NextResponse.json({ ok: true, item, sync }, { status: 201 });
}
