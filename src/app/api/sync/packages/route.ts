import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  normalizeSyncPackage,
  verifyPackageChecksum,
  type ExamSyncPackageBody,
} from "@/lib/exam-sync";
import { validateExamPackage } from "@/lib/exam-validation";
import {
  getSecuritySettings,
  requireAdminOrMentorPermission,
} from "@/lib/rbac";

export async function GET(request: Request) {
  const auth = await requireAdminOrMentorPermission([
    "canCreateExams",
    "canEditExams",
    "canPublishExams",
  ]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const packageId = searchParams.get("packageId");
  const sourceExamId = searchParams.get("sourceExamId");

  if (packageId) {
    const row = await prisma.examPublicationRequest.findUnique({
      where: { packageId },
      select: {
        id: true,
        packageId: true,
        sourceExamId: true,
        titleEn: true,
        titleHi: true,
        questionCount: true,
        status: true,
        publishedExamId: true,
        approvedBy: true,
        approvedAt: true,
        publishedAt: true,
        notifiedCount: true,
        errorMessage: true,
        retryCount: true,
        updatedAt: true,
      },
    });
    if (!row) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 });
    }
    return NextResponse.json({ request: row });
  }

  const rows = await prisma.examPublicationRequest.findMany({
    where: sourceExamId ? { sourceExamId } : undefined,
    select: {
      id: true,
      packageId: true,
      sourceExamId: true,
      titleEn: true,
      titleHi: true,
      questionCount: true,
      status: true,
      publishedExamId: true,
      approvedBy: true,
      approvedAt: true,
      publishedAt: true,
      notifiedCount: true,
      errorMessage: true,
      retryCount: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return NextResponse.json({ requests: rows });
}

export async function POST(request: Request) {
  const auth = await requireAdminOrMentorPermission("canCreateExams");
  if (auth.error) return auth.error;

  const security = await getSecuritySettings();
  if (auth.session.role === "MENTOR" && !security.allowMentorExamCreation) {
    return NextResponse.json(
      { error: "Mentor exam creation is disabled in Security Settings." },
      { status: 403 }
    );
  }

  let body: {
    package?: ExamSyncPackageBody;
    checksum?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const rawPkg = body.package;
  const checksum = String(body.checksum || "");

  if (
    !rawPkg ||
    !rawPkg.packageId ||
    !rawPkg.sourceExamId ||
    !rawPkg.exam?.titleEn ||
    !Array.isArray(rawPkg.questions) ||
    rawPkg.questions.length === 0
  ) {
    return NextResponse.json(
      { error: "Incomplete examination package." },
      { status: 400 }
    );
  }

  const pkg = normalizeSyncPackage(rawPkg);

  if (!verifyPackageChecksum(pkg, checksum)) {
    return NextResponse.json(
      { error: "Examination package checksum verification failed." },
      { status: 400 }
    );
  }

  const validation = validateExamPackage({
    titleEn: pkg.exam.titleEn,
    titleHi: pkg.exam.titleHi,
    type: pkg.exam.type,
    examTrack: pkg.exam.examTrack,
    difficulty: pkg.exam.difficulty,
    durationMinutes: pkg.exam.durationMinutes,
    marksPerCorrect: pkg.exam.marksPerCorrect,
    negativeMarks: pkg.exam.negativeMarks,
    questions: pkg.questions,
  });
  if (!validation.valid) {
    return NextResponse.json(
      { error: `Validation failed: ${validation.errors.join(" ")}` },
      { status: 400 }
    );
  }

  // Idempotent staging: NEVER inserts into Exam/Question or bypasses Production Owner approval!
  const existing = await prisma.examPublicationRequest.findUnique({
    where: { packageId: pkg.packageId },
  });

  if (existing) {
    return NextResponse.json({
      ok: true,
      deduplicated: true,
      request: {
        id: existing.id,
        packageId: existing.packageId,
        sourceExamId: existing.sourceExamId,
        status: existing.status,
        publishedExamId: existing.publishedExamId,
        errorMessage: existing.errorMessage,
        notifiedCount: existing.notifiedCount,
      },
    });
  }

  const created = await prisma.examPublicationRequest.create({
    data: {
      packageId: pkg.packageId,
      sourceExamId: pkg.sourceExamId,
      sourceOrigin: pkg.sourceOrigin || "localhost",
      submittedBy: auth.session.username,
      submittedRole: auth.session.role,
      titleEn: pkg.exam.titleEn,
      titleHi: pkg.exam.titleHi || pkg.exam.titleEn,
      examType: pkg.exam.type || "DAILY",
      examTrack: pkg.exam.examTrack || "FOUNDATION_6_9",
      difficulty: pkg.exam.difficulty || "PROGRESSIVE",
      durationMinutes: Math.max(5, Number(pkg.exam.durationMinutes || 20)),
      questionCount: pkg.questions.length,
      checksum: checksum.toLowerCase(),
      payloadJson: JSON.stringify(pkg),
      status: "PENDING", // Strictly requires live Production Owner approval
    },
    select: {
      id: true,
      packageId: true,
      sourceExamId: true,
      status: true,
      publishedExamId: true,
      errorMessage: true,
      notifiedCount: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ ok: true, request: created }, { status: 201 });
}
