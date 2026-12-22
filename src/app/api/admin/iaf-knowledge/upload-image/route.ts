import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { requireOwnerSession } from "@/lib/rbac";

export const runtime = "nodejs";

const MAX_IMAGE_SIZE = 1_500_000;

const ALLOWED_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function POST(request: Request) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid upload form." },
      { status: 400 }
    );
  }

  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Please select an image file." },
      { status: 400 }
    );
  }

  if (!ALLOWED_TYPES[file.type]) {
    return NextResponse.json(
      { error: "Only PNG, JPG, WEBP and GIF images are allowed." },
      { status: 400 }
    );
  }

  if (file.size === 0 || file.size > MAX_IMAGE_SIZE) {
    return NextResponse.json(
      { error: "Image must be smaller than 1.5 MB." },
      { status: 400 }
    );
  }

  try {
    const extension = ALLOWED_TYPES[file.type];

    const blob = await put(
      `iaf-knowledge/aircraft.${extension}`,
      file,
      {
        access: "public",
        addRandomSuffix: true,
        contentType: file.type,
      }
    );

    return NextResponse.json({
      ok: true,
      url: blob.url,
    });
  } catch {
    return NextResponse.json(
      { error: "Image upload failed. Check Vercel Blob configuration." },
      { status: 500 }
    );
  }
}
