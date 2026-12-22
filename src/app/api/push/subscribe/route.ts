import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuthenticated } from "@/lib/rbac";

export async function POST(request: Request) {
  const auth = await requireAuthenticated();
  if (auth.error) return auth.error;

  let body: {
    endpoint?: string;
    keys?: { p256dh?: string; auth?: string };
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const endpoint = body.endpoint?.trim();
  const p256dh = body.keys?.p256dh?.trim();
  const authKey = body.keys?.auth?.trim();

  if (!endpoint || !p256dh || !authKey) {
    return NextResponse.json(
      { error: "Invalid push subscription payload" },
      { status: 400 }
    );
  }

  await prisma.pushSubscription.upsert({
    where: { endpoint },
    update: {
      username: auth.session.username,
      p256dh,
      auth: authKey,
    },
    create: {
      username: auth.session.username,
      endpoint,
      p256dh,
      auth: authKey,
    },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await requireAuthenticated();
  if (auth.error) return auth.error;

  let body: { endpoint?: string } = {};
  try {
    body = await request.json();
  } catch {}

  if (body.endpoint) {
    await prisma.pushSubscription.deleteMany({
      where: {
        endpoint: body.endpoint,
        username: auth.session.username,
      },
    });
  }

  return NextResponse.json({ ok: true });
}
