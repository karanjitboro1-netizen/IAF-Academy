import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { triggerAutoSync } from "@/lib/content-sync";
import { requireOwnerSession } from "@/lib/rbac";
import { prisma } from "@/lib/db";

const TEXT_FIELDS = [
  "nameEn",
  "nameHi",
  "hqEn",
  "hqHi",
  "typeEn",
  "typeHi",
] as const;

type CommandBody = {
  nameEn?: unknown;
  nameHi?: unknown;
  hqEn?: unknown;
  hqHi?: unknown;
  typeEn?: unknown;
  typeHi?: unknown;
  sortOrder?: unknown;
  isActive?: unknown;
};

function validateBody(body: CommandBody, requireAll: boolean) {
  for (const field of TEXT_FIELDS) {
    const value = body[field];

    if (
      (requireAll || value !== undefined) &&
      (typeof value !== "string" || value.length > 500)
    ) {
      return `Invalid ${field}.`;
    }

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

  const items = await prisma.iafCommand.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  let body: CommandBody;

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

  const item = await prisma.iafCommand.create({
    data: {
      key: `command-${randomUUID()}`,
      nameEn: (body.nameEn as string).trim(),
      nameHi: (body.nameHi as string).trim(),
      hqEn: (body.hqEn as string).trim(),
      hqHi: (body.hqHi as string).trim(),
      typeEn: (body.typeEn as string).trim(),
      typeHi: (body.typeHi as string).trim(),
      sortOrder: typeof body.sortOrder === "number" ? body.sortOrder : 0,
      isActive: typeof body.isActive === "boolean" ? body.isActive : true,
    },
  });

  const sync = await triggerAutoSync({
    entityType: "COMMAND",
    entityIds: [item.id],
    actor: auth.session,
    request,
  });

  return NextResponse.json({ ok: true, item, sync }, { status: 201 });
}
