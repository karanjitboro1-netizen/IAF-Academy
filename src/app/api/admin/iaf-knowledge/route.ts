import { NextResponse } from "next/server";
import { triggerAutoSync } from "@/lib/content-sync";
import { requireOwnerSession } from "@/lib/rbac";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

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

export async function GET() {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  try {
    const items = await prisma.iafKnowledgeItem.findMany({
      orderBy: [{ category: "asc" }, { nameEn: "asc" }],
      include: {
        photos: { orderBy: { sortOrder: "asc" } },
      },
    });

    return NextResponse.json(
      { items },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not load aircraft entries." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  let body: {
    category?: string;
    nameEn?: string;
    nameHi?: string;
    roleEn?: string;
    roleHi?: string;
    origin?: string;
    factEn?: string;
    factHi?: string;

    officialNameEn?: string;
    officialNameHi?: string;
    manufacturerEn?: string;
    manufacturerHi?: string;
    firstFlight?: string;
    iafInduction?: string;
    aircraftGeneration?: string;
    natoReportingName?: string;

    length?: string;
    wingspan?: string;
    height?: string;
    emptyWeight?: string;
    maximumTakeoffWeight?: string;
    crewCapacity?: string;

    engineName?: string;
    engineManufacturer?: string;
    numberOfEngines?: string;
    maximumSpeed?: string;
    range?: string;
    serviceCeiling?: string;

    radarNameType?: string;
    navigationSystem?: string;
    cockpitTechnology?: string;
    flightControlSystem?: string;
    specialTechnologiesEn?: string;
    specialTechnologiesHi?: string;

    developmentHistoryEn?: string;
    developmentHistoryHi?: string;
    firstFlightDetailsEn?: string;
    firstFlightDetailsHi?: string;
    developmentCountry?: string;
    indianServiceHistoryEn?: string;
    indianServiceHistoryHi?: string;
    manufacturingInIndiaEn?: string;
    manufacturingInIndiaHi?: string;

    iafRoleEn?: string;
    iafRoleHi?: string;
    iafIntroductionYear?: string;
    indianManufacturerEn?: string;
    indianManufacturerHi?: string;
    indigenousComponentsEn?: string;
    indigenousComponentsHi?: string;
    importantFactsEn?: string;
    importantFactsHi?: string;

    armamentOverviewEn?: string;
    armamentOverviewHi?: string;

    imageUrl?: string | null;
    photoUrls?: string[];
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const requiredFields = [
    body.nameEn,
    body.nameHi,
    body.roleEn,
    body.roleHi,
  ];

  if (
    requiredFields.some(
      (value) => typeof value !== "string" || !value.trim()
    )
  ) {
    return NextResponse.json(
      { error: "English and Hindi names and roles are required." },
      { status: 400 }
    );
  }

  if (!CATEGORIES.includes(body.category as (typeof CATEGORIES)[number])) {
    return NextResponse.json(
      { error: "Invalid aircraft category." },
      { status: 400 }
    );
  }

  const fields = [
    body.nameEn,
    body.nameHi,
    body.roleEn,
    body.roleHi,
    body.origin ?? "",
    body.factEn ?? "",
    body.factHi ?? "",
    body.officialNameEn ?? "",
    body.officialNameHi ?? "",
    body.manufacturerEn ?? "",
    body.manufacturerHi ?? "",
    body.firstFlight ?? "",
    body.iafInduction ?? "",
    body.aircraftGeneration ?? "",
    body.natoReportingName ?? "",
    body.length ?? "",
    body.wingspan ?? "",
    body.height ?? "",
    body.emptyWeight ?? "",
    body.maximumTakeoffWeight ?? "",
    body.crewCapacity ?? "",
    body.engineName ?? "",
    body.engineManufacturer ?? "",
    body.numberOfEngines ?? "",
    body.maximumSpeed ?? "",
    body.range ?? "",
    body.serviceCeiling ?? "",
    body.radarNameType ?? "",
    body.navigationSystem ?? "",
    body.cockpitTechnology ?? "",
    body.flightControlSystem ?? "",
    body.specialTechnologiesEn ?? "",
    body.specialTechnologiesHi ?? "",
    body.developmentHistoryEn ?? "",
    body.developmentHistoryHi ?? "",
    body.firstFlightDetailsEn ?? "",
    body.firstFlightDetailsHi ?? "",
    body.developmentCountry ?? "",
    body.indianServiceHistoryEn ?? "",
    body.indianServiceHistoryHi ?? "",
    body.manufacturingInIndiaEn ?? "",
    body.manufacturingInIndiaHi ?? "",
    body.iafRoleEn ?? "",
    body.iafRoleHi ?? "",
    body.iafIntroductionYear ?? "",
    body.indianManufacturerEn ?? "",
    body.indianManufacturerHi ?? "",
    body.indigenousComponentsEn ?? "",
    body.indigenousComponentsHi ?? "",
    body.importantFactsEn ?? "",
    body.importantFactsHi ?? "",
    body.armamentOverviewEn ?? "",
    body.armamentOverviewHi ?? "",
  ];

  if (fields.some((value) => typeof value === "string" && value.length > 3000)) {
    return NextResponse.json(
      { error: "A text field exceeds the maximum allowed length." },
      { status: 400 }
    );
  }

  const imageUrl = body.imageUrl?.trim() || null;

  if (imageUrl) {
    try {
      const parsedUrl = new URL(imageUrl);
      if (parsedUrl.protocol !== "https:") throw new Error("Invalid protocol");
    } catch {
      return NextResponse.json(
        { error: "Image URL must be a valid HTTPS URL." },
        { status: 400 }
      );
    }
  }

  if (
    body.photoUrls !== undefined &&
    (
      !Array.isArray(body.photoUrls) ||
      body.photoUrls.length > 10 ||
      body.photoUrls.some((url) => typeof url !== "string")
    )
  ) {
    return NextResponse.json(
      { error: "Please provide a maximum of 10 valid photo URLs." },
      { status: 400 }
    );
  }

  const submittedPhotoUrls = (body.photoUrls ?? [])
    .map((url) => url.trim())
    .filter(Boolean);

  const urlsToSave =
    submittedPhotoUrls.length > 0
      ? submittedPhotoUrls
      : imageUrl
        ? [imageUrl]
        : [];

  for (const url of urlsToSave) {
    try {
      const parsedUrl = new URL(url);
      if (parsedUrl.protocol !== "https:") throw new Error("Invalid protocol");
    } catch {
      return NextResponse.json(
        { error: "Every photo URL must be a valid HTTPS URL." },
        { status: 400 }
      );
    }
  }

  const primaryImageUrl = urlsToSave[0] ?? imageUrl;

  const item = await prisma.iafKnowledgeItem.create({
    data: {
      category: body.category!,
      nameEn: body.nameEn!.trim(),
      nameHi: body.nameHi!.trim(),
      roleEn: body.roleEn!.trim(),
      roleHi: body.roleHi!.trim(),
      origin: body.origin?.trim() ?? "",
      factEn: body.factEn?.trim() ?? "",
      factHi: body.factHi?.trim() ?? "",

      officialNameEn: body.officialNameEn?.trim() ?? "",
      officialNameHi: body.officialNameHi?.trim() ?? "",
      manufacturerEn: body.manufacturerEn?.trim() ?? "",
      manufacturerHi: body.manufacturerHi?.trim() ?? "",
      firstFlight: body.firstFlight?.trim() ?? "",
      iafInduction: body.iafInduction?.trim() ?? "",
      aircraftGeneration: body.aircraftGeneration?.trim() ?? "",
      natoReportingName: body.natoReportingName?.trim() ?? "",

      length: body.length?.trim() ?? "",
      wingspan: body.wingspan?.trim() ?? "",
      height: body.height?.trim() ?? "",
      emptyWeight: body.emptyWeight?.trim() ?? "",
      maximumTakeoffWeight: body.maximumTakeoffWeight?.trim() ?? "",
      crewCapacity: body.crewCapacity?.trim() ?? "",

      engineName: body.engineName?.trim() ?? "",
      engineManufacturer: body.engineManufacturer?.trim() ?? "",
      numberOfEngines: body.numberOfEngines?.trim() ?? "",
      maximumSpeed: body.maximumSpeed?.trim() ?? "",
      range: body.range?.trim() ?? "",
      serviceCeiling: body.serviceCeiling?.trim() ?? "",

      radarNameType: body.radarNameType?.trim() ?? "",
      navigationSystem: body.navigationSystem?.trim() ?? "",
      cockpitTechnology: body.cockpitTechnology?.trim() ?? "",
      flightControlSystem: body.flightControlSystem?.trim() ?? "",
      specialTechnologiesEn: body.specialTechnologiesEn?.trim() ?? "",
      specialTechnologiesHi: body.specialTechnologiesHi?.trim() ?? "",

      developmentHistoryEn: body.developmentHistoryEn?.trim() ?? "",
      developmentHistoryHi: body.developmentHistoryHi?.trim() ?? "",
      firstFlightDetailsEn: body.firstFlightDetailsEn?.trim() ?? "",
      firstFlightDetailsHi: body.firstFlightDetailsHi?.trim() ?? "",
      developmentCountry: body.developmentCountry?.trim() ?? "",
      indianServiceHistoryEn: body.indianServiceHistoryEn?.trim() ?? "",
      indianServiceHistoryHi: body.indianServiceHistoryHi?.trim() ?? "",
      manufacturingInIndiaEn: body.manufacturingInIndiaEn?.trim() ?? "",
      manufacturingInIndiaHi: body.manufacturingInIndiaHi?.trim() ?? "",

      iafRoleEn: body.iafRoleEn?.trim() ?? "",
      iafRoleHi: body.iafRoleHi?.trim() ?? "",
      iafIntroductionYear: body.iafIntroductionYear?.trim() ?? "",
      indianManufacturerEn: body.indianManufacturerEn?.trim() ?? "",
      indianManufacturerHi: body.indianManufacturerHi?.trim() ?? "",
      indigenousComponentsEn: body.indigenousComponentsEn?.trim() ?? "",
      indigenousComponentsHi: body.indigenousComponentsHi?.trim() ?? "",
      importantFactsEn: body.importantFactsEn?.trim() ?? "",
      importantFactsHi: body.importantFactsHi?.trim() ?? "",

      armamentOverviewEn: body.armamentOverviewEn?.trim() ?? "",
      armamentOverviewHi: body.armamentOverviewHi?.trim() ?? "",

      imageUrl: primaryImageUrl,
      photos: {
        create: urlsToSave.map((url, sortOrder) => ({
          imageUrl: url,
          sortOrder,
        })),
      },
    },
    include: {
      photos: { orderBy: { sortOrder: "asc" } },
    },
  });

  const sync = await triggerAutoSync({
    entityType: "AIRCRAFT",
    entityIds: [item.id],
    actor: auth.session,
    request,
  });

  return NextResponse.json({ ok: true, item, sync }, { status: 201 });
}
