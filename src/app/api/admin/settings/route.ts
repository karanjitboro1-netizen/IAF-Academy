import { NextResponse } from "next/server";
import { triggerAutoSync } from "@/lib/content-sync";
import { requireAuthenticated, requireOwnerSession } from "@/lib/rbac";
import { prisma } from "@/lib/db";

export async function GET() {
  const auth = await requireAuthenticated();
  if (auth.error) return auth.error;

  const setting = await prisma.siteSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      academyName: "IAF – Indian Air Force Academy",
      cadetName: "Cadet",
      targetGoal: "Foundation (Class 6–12) → Indian Air Force",
      defaultLanguage: "en",
    },
  });
  return NextResponse.json({ setting });
}

export async function PATCH(request: Request) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  let body: {
    cadetName?: string;
    targetGoal?: string;
    defaultLanguage?: string;
    welcomeMessageEn?: string;
    welcomeMessageHi?: string;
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
      ...(typeof body.welcomeMessageEn === "string"
        ? { welcomeMessageEn: body.welcomeMessageEn.trim() }
        : {}),
      ...(typeof body.welcomeMessageHi === "string"
        ? { welcomeMessageHi: body.welcomeMessageHi.trim() }
        : {}),
    },
    create: {
      id: "default",
      academyName: "IAF – Indian Air Force Academy",
      cadetName: body.cadetName?.trim() || "Cadet",
      targetGoal:
        body.targetGoal?.trim() || "Foundation (Class 6–12) → Indian Air Force",
      defaultLanguage: body.defaultLanguage === "hi" ? "hi" : "en",
      welcomeMessageEn:
        body.welcomeMessageEn?.trim() ||
        "Stay consistent with your daily MCQ drills and Sunday Full-Length Mocks to build your foundation for the Indian Air Force.",
      welcomeMessageHi:
        body.welcomeMessageHi?.trim() ||
        "भारतीय वायु सेना की मजबूत नींव बनाने के लिए रोज़ाना अभ्यास सेट और रविवार पूर्ण-लंबाई मॉक टेस्ट हल करें।",
    },
  });

  if (typeof body.cadetName === "string" && body.cadetName.trim()) {
    await prisma.userAccount.updateMany({
      where: { id: "cadet-primary" },
      data: { displayName: body.cadetName.trim() },
    });
  }

  const sync = await triggerAutoSync({
    entityType: "SETTINGS",
    entityIds: ["default"],
    actor: auth.session,
    request,
  });

  return NextResponse.json({ ok: true, setting, sync });
}
