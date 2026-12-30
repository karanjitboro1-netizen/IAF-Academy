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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;

  let body: OverviewBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  for (const field of TEXT_FIELDS) {
    const value = body[field];
    if (
      value !== undefined &&
      (typeof value !== "string" ||
        value.length > (field === "sanskritText" ? 2000 : 5000))
    ) {
      return NextResponse.json(
        { error: `Invalid ${field}.` },
        { status: 400 }
      );
    }
  }

  for (const field of ["titleEn", "titleHi", "contentEn", "contentHi"] as const) {
    const value = body[field];
    if (value !== undefined && (typeof value !== "string" || !value.trim())) {
      return NextResponse.json(
        { error: `${field} cannot be empty.` },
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
    return NextResponse.json(
      { error: "Invalid sortOrder." },
      { status: 400 }
    );
  }

  if (
    body.isActive !== undefined &&
    typeof body.isActive !== "boolean"
  ) {
    return NextResponse.json(
      { error: "Invalid isActive." },
      { status: 400 }
    );
  }

  const data = {
    ...(typeof body.titleEn === "string" ? { titleEn: body.titleEn.trim() } : {}),
    ...(typeof body.titleHi === "string" ? { titleHi: body.titleHi.trim() } : {}),
    ...(typeof body.contentEn === "string" ? { contentEn: body.contentEn.trim() } : {}),
    ...(typeof body.contentHi === "string" ? { contentHi: body.contentHi.trim() } : {}),
    ...(typeof body.sanskritText === "string"
      ? { sanskritText: body.sanskritText.trim() }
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
    const item = await prisma.iafOverviewItem.update({
      where: { id },
      data,
    });

    const sync = await triggerAutoSync({
      entityType: "MOTTO",
      entityIds: [item.id],
      actor: auth.session,
      request,
    });

    return NextResponse.json({ ok: true, item, sync });
  } catch {
    return NextResponse.json(
      { error: "Motto & Facts entry not found." },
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
    await prisma.iafOverviewItem.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Motto & Facts entry not found." },
      { status: 404 }
    );
  }
}
