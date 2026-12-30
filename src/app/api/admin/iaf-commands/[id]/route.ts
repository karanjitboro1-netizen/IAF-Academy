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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;

  let body: CommandBody;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  for (const field of TEXT_FIELDS) {
    const value = body[field];

    if (
      value !== undefined &&
      (typeof value !== "string" || value.length > 500 || !value.trim())
    ) {
      return NextResponse.json(
        { error: `Invalid ${field}.` },
        { status: 400 }
      );
    }
  }

  if (
    body.sortOrder !== undefined &&
    (!Number.isInteger(body.sortOrder) ||
      (body.sortOrder as number) < 0 ||
      (body.sortOrder as number) > 100000)
  ) {
    return NextResponse.json({ error: "Invalid sortOrder." }, { status: 400 });
  }

  if (
    body.isActive !== undefined &&
    typeof body.isActive !== "boolean"
  ) {
    return NextResponse.json({ error: "Invalid isActive." }, { status: 400 });
  }

  const data = {
    ...(typeof body.nameEn === "string" ? { nameEn: body.nameEn.trim() } : {}),
    ...(typeof body.nameHi === "string" ? { nameHi: body.nameHi.trim() } : {}),
    ...(typeof body.hqEn === "string" ? { hqEn: body.hqEn.trim() } : {}),
    ...(typeof body.hqHi === "string" ? { hqHi: body.hqHi.trim() } : {}),
    ...(typeof body.typeEn === "string" ? { typeEn: body.typeEn.trim() } : {}),
    ...(typeof body.typeHi === "string" ? { typeHi: body.typeHi.trim() } : {}),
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
    const item = await prisma.iafCommand.update({
      where: { id },
      data,
    });

    const sync = await triggerAutoSync({
      entityType: "COMMAND",
      entityIds: [item.id],
      actor: auth.session,
      request,
    });

    return NextResponse.json({ ok: true, item, sync });
  } catch {
    return NextResponse.json(
      { error: "IAF Command not found." },
      { status: 404 }
    );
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
    await prisma.iafCommand.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "IAF Command not found." },
      { status: 404 }
    );
  }
}
