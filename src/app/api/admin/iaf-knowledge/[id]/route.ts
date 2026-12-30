import { NextResponse } from "next/server";
import { triggerAutoSync } from "@/lib/content-sync";
import { requireOwnerSession } from "@/lib/rbac";
import { prisma } from "@/lib/db";

const CATEGORIES = [
  "FIGHTER",
  "TRANSPORT",
  "HELICOPTERS",
  "AIR_DEFENCE",
  "TRAINING",
  "RADAR_AWACS",
  "UAV",
  "MISSILES",
] as const;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (
    body.category !== undefined &&
    (typeof body.category !== "string" ||
      !CATEGORIES.includes(body.category as (typeof CATEGORIES)[number]))
  ) {
    return NextResponse.json({ error: "Invalid category." }, { status: 400 });
  }

  const textFields = [
    "nameEn",
    "nameHi",
    "roleEn",
    "roleHi",
    "origin",
    "factEn",
    "factHi",
    "officialNameEn",
    "officialNameHi",
    "manufacturerEn",
    "manufacturerHi",
    "firstFlight",
    "iafInduction",
    "aircraftGeneration",
    "natoReportingName",
    "length",
    "wingspan",
    "height",
    "emptyWeight",
    "maximumTakeoffWeight",
    "crewCapacity",
    "engineName",
    "engineManufacturer",
    "numberOfEngines",
    "maximumSpeed",
    "range",
    "serviceCeiling",
    "radarNameType",
    "navigationSystem",
    "cockpitTechnology",
    "flightControlSystem",
    "specialTechnologiesEn",
    "specialTechnologiesHi",
    "developmentHistoryEn",
    "developmentHistoryHi",
    "firstFlightDetailsEn",
    "firstFlightDetailsHi",
    "developmentCountry",
    "indianServiceHistoryEn",
    "indianServiceHistoryHi",
    "manufacturingInIndiaEn",
    "manufacturingInIndiaHi",
    "iafRoleEn",
    "iafRoleHi",
    "iafIntroductionYear",
    "indianManufacturerEn",
    "indianManufacturerHi",
    "indigenousComponentsEn",
    "indigenousComponentsHi",
    "importantFactsEn",
    "importantFactsHi",
    "armamentOverviewEn",
    "armamentOverviewHi",
  ] as const;

  for (const field of textFields) {
    if (body[field] !== undefined) {
      if (typeof body[field] !== "string" || body[field].length > 3000) {
        return NextResponse.json(
          { error: `Invalid ${field}.` },
          { status: 400 }
        );
      }
    }
  }

  for (const field of ["nameEn", "nameHi", "roleEn", "roleHi"] as const) {
    if (typeof body[field] === "string" && !body[field].trim()) {
      return NextResponse.json(
        { error: `${field} cannot be empty.` },
        { status: 400 }
      );
    }
  }

  let imageUrl: string | null | undefined;
  if (body.imageUrl !== undefined) {
    if (body.imageUrl === null || body.imageUrl === "") {
      imageUrl = null;
    } else if (typeof body.imageUrl === "string") {
      try {
        const parsedUrl = new URL(body.imageUrl);
        if (parsedUrl.protocol !== "https:") throw new Error("Invalid protocol");
        imageUrl = body.imageUrl;
      } catch {
        return NextResponse.json(
          { error: "Image URL must be a valid HTTPS URL." },
          { status: 400 }
        );
      }
    } else {
      return NextResponse.json(
        { error: "Invalid image URL." },
        { status: 400 }
      );
    }
  }

  if (
    body.photoUrlsToAdd !== undefined &&
    (
      !Array.isArray(body.photoUrlsToAdd) ||
      body.photoUrlsToAdd.length > 10 ||
      body.photoUrlsToAdd.some((url) => typeof url !== "string")
    )
  ) {
    return NextResponse.json(
      { error: "Please provide a maximum of 10 valid new photo URLs." },
      { status: 400 }
    );
  }

  const photosToAdd = Array.isArray(body.photoUrlsToAdd)
    ? (body.photoUrlsToAdd as string[]).map((url) => url.trim()).filter(Boolean)
    : [];

  for (const url of photosToAdd) {
    try {
      const parsedUrl = new URL(url);
      if (parsedUrl.protocol !== "https:") throw new Error("Invalid protocol");
    } catch {
      return NextResponse.json(
        { error: "Every new photo URL must be a valid HTTPS URL." },
        { status: 400 }
      );
    }
  }

  try {
    const item = await prisma.$transaction(async (tx) => {
      const existing = await tx.iafKnowledgeItem.findUnique({
        where: { id },
        select: {
          id: true,
          imageUrl: true,
          _count: { select: { photos: true } },
        },
      });

      if (!existing) {
        throw new Error("AIRCRAFT_NOT_FOUND");
      }

      return tx.iafKnowledgeItem.update({
      where: { id },
      data: {
        ...(typeof body.category === "string"
          ? { category: body.category }
          : {}),
        ...(typeof body.nameEn === "string"
          ? { nameEn: body.nameEn.trim() }
          : {}),
        ...(typeof body.nameHi === "string"
          ? { nameHi: body.nameHi.trim() }
          : {}),
        ...(typeof body.roleEn === "string"
          ? { roleEn: body.roleEn.trim() }
          : {}),
        ...(typeof body.roleHi === "string"
          ? { roleHi: body.roleHi.trim() }
          : {}),
        ...(typeof body.origin === "string"
          ? { origin: body.origin.trim() }
          : {}),
        ...(typeof body.factEn === "string"
          ? { factEn: body.factEn.trim() }
          : {}),
        ...(typeof body.factHi === "string"
          ? { factHi: body.factHi.trim() }
          : {}),

        ...Object.fromEntries(
          [
            "officialNameEn",
            "officialNameHi",
            "manufacturerEn",
            "manufacturerHi",
            "firstFlight",
            "iafInduction",
            "aircraftGeneration",
            "natoReportingName",
            "length",
            "wingspan",
            "height",
            "emptyWeight",
            "maximumTakeoffWeight",
            "crewCapacity",
            "engineName",
            "engineManufacturer",
            "numberOfEngines",
            "maximumSpeed",
            "range",
            "serviceCeiling",
            "radarNameType",
            "navigationSystem",
            "cockpitTechnology",
            "flightControlSystem",
            "specialTechnologiesEn",
            "specialTechnologiesHi",
            "developmentHistoryEn",
            "developmentHistoryHi",
            "firstFlightDetailsEn",
            "firstFlightDetailsHi",
            "developmentCountry",
            "indianServiceHistoryEn",
            "indianServiceHistoryHi",
            "manufacturingInIndiaEn",
            "manufacturingInIndiaHi",
            "iafRoleEn",
            "iafRoleHi",
            "iafIntroductionYear",
            "indianManufacturerEn",
            "indianManufacturerHi",
            "indigenousComponentsEn",
            "indigenousComponentsHi",
            "importantFactsEn",
            "importantFactsHi",
            "armamentOverviewEn",
            "armamentOverviewHi",
          ]
            .filter(
              (field) => typeof body[field] === "string"
            )
            .map((field) => [
              field,
              (body[field] as string).trim(),
            ])
        ),

        ...(imageUrl !== undefined
          ? { imageUrl }
          : existing.imageUrl === null && photosToAdd.length > 0
            ? { imageUrl: photosToAdd[0] }
            : {}),
        ...(photosToAdd.length > 0
          ? {
              photos: {
                create: [
                  ...(existing._count.photos === 0 && existing.imageUrl
                    ? [{ imageUrl: existing.imageUrl, sortOrder: 0 }]
                    : []),
                  ...photosToAdd.map((url, index) => ({
                    imageUrl: url,
                    sortOrder:
                      existing._count.photos +
                      (existing._count.photos === 0 && existing.imageUrl ? 1 : 0) +
                      index,
                  })),
                ],
              },
            }
          : {}),
      },
      include: {
        photos: { orderBy: { sortOrder: "asc" } },
      },
    });
    });

    const sync = await triggerAutoSync({
      entityType: "AIRCRAFT",
      entityIds: [item.id],
      actor: auth.session,
      request,
    });

    return NextResponse.json({ ok: true, item, sync });
  } catch {
    return NextResponse.json(
      { error: "Aircraft or missile entry not found." },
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
    await prisma.iafKnowledgeItem.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Aircraft or missile entry not found." },
      { status: 404 }
    );
  }
}
