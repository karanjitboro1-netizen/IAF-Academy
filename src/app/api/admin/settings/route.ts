import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const setting = await prisma.siteSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      academyName: "IAF – Indian Air Force Academy",
      cadetName: "Cadet",
      targetGoal: "Foundation (Class 6–9) → Indian Air Force",
      defaultLanguage: "en",
    },
  });
  return NextResponse.json({ setting });
}

export async function PATCH(request: Request) {
  const session = await getServerSession();
  if (!session || session.role !== "MENTOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: {
    cadetName?: string;
    targetGoal?: string;
    defaultLanguage?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const setting = await prisma.siteSetting.upsert({
    where: { id: "default" },
    update: {
      ...(typeof body.cadetName === "string" && body.cadetName.trim()
        ? { cadetName: body.cadetName.trim() }
        : {}),
      ...(typeof body.targetGoal === "string" && body.targetGoal.trim()
        ? { targetGoal: body.targetGoal.trim() }
        : {}),
      ...(body.defaultLanguage === "en" || body.defaultLanguage === "hi"
        ? { defaultLanguage: body.defaultLanguage }
        : {}),
    },
    create: {
      id: "default",
      academyName: "IAF – Indian Air Force Academy",
      cadetName: body.cadetName?.trim() || "Cadet",
      targetGoal:
        body.targetGoal?.trim() || "Foundation (Class 6–9) → Indian Air Force",
      defaultLanguage: body.defaultLanguage === "hi" ? "hi" : "en",
    },
  });

  return NextResponse.json({ ok: true, setting });
}
