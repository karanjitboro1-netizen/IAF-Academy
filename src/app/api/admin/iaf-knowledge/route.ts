import { NextResponse } from "next/server";
import { triggerAutoSync } from "@/lib/content-sync";
import {
  isValidKnowledgeCategory,
  validateAndExtractKnowledgePayload,
  type IafKnowledgeDbFields,
} from "@/lib/iaf-knowledge-form";
import { requireOwnerSession } from "@/lib/rbac";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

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
      { error: "Could not load aircraft and missile entries." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  let body: Record<string, unknown> & {
    category?: string;
    imageUrl?: string | null;
    photoUrls?: string[];
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!isValidKnowledgeCategory(body.category)) {
    return NextResponse.json(
      { error: "Invalid aircraft or missile category." },
      { status: 400 }
    );
  }

  const validated = validateAndExtractKnowledgePayload({
    body,
    effectiveCategory: body.category,
    mode: "create",
  });

  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  const imageUrl =
    typeof body.imageUrl === "string" ? body.imageUrl.trim() || null : null;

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
  const dbFields = validated.dbFields as IafKnowledgeDbFields;

  const item = await prisma.iafKnowledgeItem.create({
    data: {
      category: validated.category,
      ...dbFields,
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
