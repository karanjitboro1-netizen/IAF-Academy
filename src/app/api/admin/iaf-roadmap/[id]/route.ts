import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { triggerAutoSync } from "@/lib/content-sync";
import { requireOwnerSession } from "@/lib/rbac";
import {
  extractRoadmapData,
  type RoadmapBody,
  validateRoadmapBody,
} from "@/lib/iaf-roadmap";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;

  let body: RoadmapBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const validationError = validateRoadmapBody(body, false);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const data = extractRoadmapData(body, false);
  if (Object.keys(data).length === 0) {
    return NextResponse.json(
      { error: "No valid fields supplied." },
      { status: 400 }
    );
  }

  try {
    const item = await prisma.iafRoadmapItem.update({
      where: { id },
      data,
    });
    const sync = await triggerAutoSync({
      entityType: "ROADMAP",
      entityIds: [item.id],
      actor: auth.session,
      request,
    });
    return NextResponse.json({ ok: true, item, sync });
  } catch {
    return NextResponse.json(
      { error: "Career Roadmap item not found." },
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
    await prisma.iafRoadmapItem.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Career Roadmap item not found." },
      { status: 404 }
    );
  }
}
