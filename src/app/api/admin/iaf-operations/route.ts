import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { triggerAutoSync } from "@/lib/content-sync";
import { requireOwnerSession } from "@/lib/rbac";
import { prisma } from "@/lib/db";

type Body = Record<string, unknown>;

const TEXT_FIELDS = [
  "year", "titleEn", "titleHi", "descEn", "descHi",
  "operationCategory",
  "backgroundEn", "backgroundHi",
  "objectiveEn", "objectiveHi",
  "roleEn", "roleHi",
  "significanceEn", "significanceHi",
  "factsJson", "datesJson", "heroesJson",
  "relatedOperationsJson", "galleryJson", "sourcesJson",
] as const;

const LIMITS: Record<string, number> = {
  year: 30, titleEn: 300, titleHi: 300,
  descEn: 10000, descHi: 10000,
  operationCategory: 100,
  backgroundEn: 20000, backgroundHi: 20000,
  objectiveEn: 12000, objectiveHi: 12000,
  roleEn: 12000, roleHi: 12000,
  significanceEn: 12000, significanceHi: 12000,
  factsJson: 20000, datesJson: 20000,
  heroesJson: 20000, relatedOperationsJson: 10000,
  galleryJson: 30000, sourcesJson: 20000,
};

const JSON_ARRAY_FIELDS = [
  "factsJson", "datesJson", "heroesJson",
  "relatedOperationsJson", "galleryJson", "sourcesJson",
];

function validateBody(body: Body, requireAll: boolean) {
  for (const field of TEXT_FIELDS) {
    const value = body[field];

    if (requireAll && ["year", "titleEn", "titleHi", "descEn", "descHi"].includes(field)) {
      if (typeof value !== "string" || !value.trim()) {
        return `Invalid or missing ${field}.`;
      }
    }

    if (value !== undefined &&
      (typeof value !== "string" || value.length > LIMITS[field])) {
      return `Invalid ${field}.`;
    }
  }

  if (body.category !== undefined &&
    !["AIR_FORCE", "ARMY", "NAVY", "JOINT"].includes(String(body.category))) {
    return "Invalid service category.";
  }

  if (body.operationCategory !== undefined &&
    !(body.operationCategory as string).trim()) {
    return "Operation category is required.";
  }

  for (const field of JSON_ARRAY_FIELDS) {
    if (body[field] !== undefined) {
      try {
        if (!Array.isArray(JSON.parse(body[field] as string))) {
          return `${field} must contain a JSON array.`;
        }
      } catch {
        return `${field} contains invalid JSON.`;
      }
    }
  }

  if (body.coverImageUrl !== undefined && body.coverImageUrl !== null &&
    body.coverImageUrl !== "") {
    if (typeof body.coverImageUrl !== "string" || body.coverImageUrl.length > 2048) {
      return "Invalid cover image URL.";
    }
    try {
      const url = new URL(body.coverImageUrl);
      if (!["http:", "https:"].includes(url.protocol)) return "Invalid cover image URL.";
    } catch {
      return "Invalid cover image URL.";
    }
  }

  if (body.status !== undefined && !["DRAFT", "PUBLISHED"].includes(String(body.status))) {
    return "Invalid publishing status.";
  }

  if (body.sortOrder !== undefined &&
    (!Number.isInteger(body.sortOrder) || (body.sortOrder as number) < 0 ||
      (body.sortOrder as number) > 100000)) {
    return "Invalid display order.";
  }

  for (const field of ["isActive", "isFeatured"]) {
    if (body[field] !== undefined && typeof body[field] !== "boolean") {
      return `Invalid ${field}.`;
    }
  }

  return null;
}

function operationData(body: Body) {
  return {
    ...(typeof body.category === "string" ? { category: body.category } : {}),
    ...(typeof body.year === "string" ? { year: body.year.trim() } : {}),
    ...(typeof body.titleEn === "string" ? { titleEn: body.titleEn.trim() } : {}),
    ...(typeof body.titleHi === "string" ? { titleHi: body.titleHi.trim() } : {}),
    ...(typeof body.descEn === "string" ? { descEn: body.descEn.trim() } : {}),
    ...(typeof body.descHi === "string" ? { descHi: body.descHi.trim() } : {}),
    ...(typeof body.operationCategory === "string" ? { operationCategory: body.operationCategory.trim() } : {}),
    ...(typeof body.backgroundEn === "string" ? { backgroundEn: body.backgroundEn } : {}),
    ...(typeof body.backgroundHi === "string" ? { backgroundHi: body.backgroundHi } : {}),
    ...(typeof body.objectiveEn === "string" ? { objectiveEn: body.objectiveEn } : {}),
    ...(typeof body.objectiveHi === "string" ? { objectiveHi: body.objectiveHi } : {}),
    ...(typeof body.roleEn === "string" ? { roleEn: body.roleEn } : {}),
    ...(typeof body.roleHi === "string" ? { roleHi: body.roleHi } : {}),
    ...(typeof body.significanceEn === "string" ? { significanceEn: body.significanceEn } : {}),
    ...(typeof body.significanceHi === "string" ? { significanceHi: body.significanceHi } : {}),
    ...(typeof body.factsJson === "string" ? { factsJson: body.factsJson } : {}),
    ...(typeof body.datesJson === "string" ? { datesJson: body.datesJson } : {}),
    ...(typeof body.heroesJson === "string" ? { heroesJson: body.heroesJson } : {}),
    ...(typeof body.relatedOperationsJson === "string" ? { relatedOperationsJson: body.relatedOperationsJson } : {}),
    ...(typeof body.coverImageUrl === "string" || body.coverImageUrl === null
      ? { coverImageUrl: body.coverImageUrl as string | null } : {}),
    ...(typeof body.galleryJson === "string" ? { galleryJson: body.galleryJson } : {}),
    ...(typeof body.sourcesJson === "string" ? { sourcesJson: body.sourcesJson } : {}),
    ...(typeof body.status === "string" ? { status: body.status } : {}),
    ...(typeof body.isFeatured === "boolean" ? { isFeatured: body.isFeatured } : {}),
    ...(typeof body.sortOrder === "number" ? { sortOrder: body.sortOrder } : {}),
    ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
  };
}

export async function GET() {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const items = await prisma.iafOperation.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  let body: Body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const error = validateBody(body, true);
  if (error) return NextResponse.json({ error }, { status: 400 });

  const item = await prisma.iafOperation.create({
    data: {
      key: `operation-${randomUUID()}`,
      category: typeof body.category === "string" ? body.category : "AIR_FORCE",
      year: (body.year as string).trim(),
      titleEn: (body.titleEn as string).trim(),
      titleHi: (body.titleHi as string).trim(),
      descEn: (body.descEn as string).trim(),
      descHi: (body.descHi as string).trim(),
      ...operationData(body),
    },
  });

  const sync = await triggerAutoSync({
    entityType: "OPERATION",
    entityIds: [item.id],
    actor: auth.session,
    request,
  });

  return NextResponse.json({ ok: true, item, sync }, { status: 201 });
}