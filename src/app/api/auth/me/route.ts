import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  const setting = await prisma.siteSetting.findUnique({
    where: { id: "default" },
  });
  return NextResponse.json({
    authenticated: true,
    session,
    setting,
  });
}
