import { NextResponse } from "next/server";
import { del } from "@vercel/blob";
import { triggerAutoSync } from "@/lib/content-sync";
import { requireOwnerSession } from "@/lib/rbac";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string; photoId: string }> }
) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const { id, photoId } = await context.params;

  try {
    let imageUrl: string | null = null;

    if (photoId === "legacy") {
      const item = await prisma.iafKnowledgeItem.findUnique({
        where: { id },
        select: { imageUrl: true },
      });

      if (!item?.imageUrl) {
        return NextResponse.json(
          { error: "Photo not found." },
          { status: 404 }
        );
      }

      imageUrl = item.imageUrl;

      await prisma.iafKnowledgeItem.update({
        where: { id },
        data: { imageUrl: null, updatedAt: new Date() },
      });
    } else {
      const photo = await prisma.iafKnowledgeImage.findFirst({
        where: { id: photoId, itemId: id },
        select: {
          id: true,
          imageUrl: true,
          item: { select: { imageUrl: true } },
        },
      });

      if (!photo) {
        return NextResponse.json(
          { error: "Photo not found." },
          { status: 404 }
        );
      }

      imageUrl = photo.imageUrl;

      await prisma.$transaction(async (tx) => {
        await tx.iafKnowledgeImage.delete({
          where: { id: photo.id },
        });

        await tx.iafKnowledgeItem.update({
          where: { id },
          data: {
            updatedAt: new Date(),
            ...(photo.item.imageUrl === imageUrl ? { imageUrl: null } : {}),
          },
        });
      });
    }

    const remainingReferences = await prisma.iafKnowledgeImage.count({
      where: { imageUrl },
    });

    const legacyReferences = await prisma.iafKnowledgeItem.count({
      where: { imageUrl },
    });

    if (remainingReferences === 0 && legacyReferences === 0) {
      await del(imageUrl);
    }

    const sync = await triggerAutoSync({
      entityType: "AIRCRAFT",
      entityIds: [id],
      actor: auth.session,
      request,
    });

    return NextResponse.json({ ok: true, sync });
  } catch {
    return NextResponse.json(
      { error: "Could not remove photo. Please try again." },
      { status: 500 }
    );
  }
}
