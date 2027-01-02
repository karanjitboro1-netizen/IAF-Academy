import { NextResponse } from "next/server";
import { triggerAutoSync } from "@/lib/content-sync";
import {
  isValidKnowledgeCategory,
  validateAndExtractKnowledgePayload,
  type IafKnowledgeCategory,
} from "@/lib/iaf-knowledge-form";
import { requireOwnerSession } from "@/lib/rbac";
import { prisma } from "@/lib/db";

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

  if (body.category !== undefined && !isValidKnowledgeCategory(body.category)) {
    return NextResponse.json({ error: "Invalid category." }, { status: 400 });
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
    const existing = await prisma.iafKnowledgeItem.findUnique({
      where: { id },
      select: {
        id: true,
        category: true,
        imageUrl: true,
        _count: { select: { photos: true } },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Aircraft or missile entry not found." },
        { status: 404 }
      );
    }

    const effectiveCategory = (
      typeof body.category === "string" ? body.category : existing.category
    ) as IafKnowledgeCategory;

    if (!isValidKnowledgeCategory(effectiveCategory)) {
      return NextResponse.json({ error: "Invalid category." }, { status: 400 });
    }

    const validated = validateAndExtractKnowledgePayload({
      body,
      effectiveCategory,
      mode: "update",
      previousCategory: existing.category,
    });

    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const item = await prisma.$transaction(async (tx) => {
      return tx.iafKnowledgeItem.update({
        where: { id },
        data: {
          ...(typeof body.category === "string"
            ? { category: body.category }
            : {}),
          ...validated.dbFields,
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
