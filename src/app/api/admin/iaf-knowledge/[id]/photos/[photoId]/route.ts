import { NextResponse } from "next/server";
import { del } from "@vercel/blob";
import { requireOwnerSession } from "@/lib/rbac";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

export async function DELETE(
  _request: Request,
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
        data: { imageUrl: null },
      });
    } else {
      const photo = await prisma.iafKnowledgeImage.findFirst({
        where: { id: photoId, itemId: id },
        select: { id: true, imageUrl: true },
      });

      if (!photo) {
        return NextResponse.json(
          { error: "Photo not found." },
          { status: 404 }
        );
      }

      imageUrl = photo.imageUrl;

      await prisma.iafKnowledgeImage.delete({
        where: { id: photo.id },
      });

      await prisma.iafKnowledgeItem.updateMany({
        where: { id, imageUrl },
        data: { imageUrl: null },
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

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Could not remove photo. Please try again." },
      { status: 500 }
    );
  }
}
