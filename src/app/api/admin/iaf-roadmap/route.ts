import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { triggerAutoSync } from "@/lib/content-sync";
import { requireOwnerSession } from "@/lib/rbac";
import {
  extractRoadmapData,
  type RoadmapBody,
  validateRoadmapBody,
} from "@/lib/iaf-roadmap";

export async function GET() {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const items = await prisma.iafRoadmapItem.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  let body: RoadmapBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const validationError = validateRoadmapBody(body, true);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const fields = extractRoadmapData(body, true) as {
    stageEn: string;
    stageHi: string;
    descEn: string;
    descHi: string;
    eligibility: string;
    ageCriteria: string;
    educationQualification: string;
    selectionProcess: string;
    preparationGuidance: string;
    imageUrl: string | null;
    sortOrder: number;
    isActive: boolean;
  };

  const item = await prisma.iafRoadmapItem.create({
    data: {
      key: `roadmap-${randomUUID()}`,
      ...fields,
    },
  });

  const sync = await triggerAutoSync({
    entityType: "ROADMAP",
    entityIds: [item.id],
    actor: auth.session,
    request,
  });

  return NextResponse.json({ ok: true, item, sync }, { status: 201 });
}
