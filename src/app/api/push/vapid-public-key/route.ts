import { NextResponse } from "next/server";
import { requireAuthenticated } from "@/lib/rbac";

export async function GET() {
  const auth = await requireAuthenticated();
  if (auth.error) return auth.error;

  const publicKey =
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
    process.env.VAPID_PUBLIC_KEY ||
    "";

  return NextResponse.json({ publicKey });
}
