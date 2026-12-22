import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { safeParseOptions } from "@/lib/constants";
import { prisma } from "@/lib/db";
import {
  computePackageChecksum,
  isCloudProductionRuntime,
  normalizeSyncPackage,
  type ExamSyncPackageBody,
} from "@/lib/exam-sync";
import { validateExamPackage } from "@/lib/exam-validation";
import { requireAdminOrMentorPermission } from "@/lib/rbac";

const DEFAULT_PROD_URL = "https://iaf-prep.vercel.app";

function getProductionTargetUrl(): string {
  return (
    process.env.PRODUCTION_SYNC_URL ||
    process.env.NEXT_PUBLIC_PRODUCTION_URL ||
    DEFAULT_PROD_URL
  ).replace(/\/+$/, "");
}

async function authenticateWithProduction(
  prodUrl: string,
  username: string,
  password: string
): Promise<string> {
  const loginRes = await fetch(`${prodUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const loginData = await loginRes.json().catch(() => ({}));
  if (!loginRes.ok) {
    throw new Error(
      loginData.error ||
        `Production authentication failed (HTTP ${loginRes.status}).`
    );
  }

  const setCookie = loginRes.headers.get("set-cookie") || "";
  const match = setCookie.match(/iaf_academy_session=[^;]+/);
  if (!match) {
    throw new Error("Production did not return a valid session cookie.");
  }
  return match[0];
}

export async function GET(request: Request) {
  const auth = await requireAdminOrMentorPermission([
    "canCreateExams",
    "canEditExams",
    "canPublishExams",
    "canDeleteExams",
  ]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const refreshRemote = searchParams.get("refresh") === "1";

  const localRequests = await prisma.examPublicationRequest.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const isCloudProd = isCloudProductionRuntime(request.headers.get("host"));

  if (
    refreshRemote &&
    !isCloudProd &&
    localRequests.length > 0 &&
    process.env.OWNER_USERNAME &&
    process.env.OWNER_PASSWORD
  ) {
    const prodUrl = getProductionTargetUrl();
    try {
      const cookie = await authenticateWithProduction(
        prodUrl,
        process.env.OWNER_USERNAME,
        process.env.OWNER_PASSWORD
      );
      const remoteRes = await fetch(`${prodUrl}/api/sync/packages`, {
        headers: { Cookie: cookie },
        cache: "no-store",
      });
      if (remoteRes.ok) {
        const remoteData = await remoteRes.json();
        const remoteList: Array<{
          packageId: string;
          status: string;
          publishedExamId: string | null;
          approvedBy: string | null;
          approvedAt: string | null;
          publishedAt: string | null;
          notifiedCount: number;
          errorMessage: string | null;
          retryCount: number;
        }> = remoteData.requests || [];

        const remoteByPkg = new Map(remoteList.map((r) => [r.packageId, r]));
        for (const loc of localRequests) {
          const rem = remoteByPkg.get(loc.packageId);
          if (rem && rem.status !== loc.status) {
            await prisma.examPublicationRequest.update({
              where: { id: loc.id },
              data: {
                status: rem.status,
                publishedExamId: rem.publishedExamId,
                approvedBy: rem.approvedBy,
                approvedAt: rem.approvedAt ? new Date(rem.approvedAt) : null,
                publishedAt: rem.publishedAt ? new Date(rem.publishedAt) : null,
                notifiedCount: rem.notifiedCount ?? 0,
                errorMessage: rem.errorMessage,
                retryCount: rem.retryCount ?? loc.retryCount,
              },
            });
          }
        }
      }
    } catch {
      // Non-fatal: return local mirror if Production refresh couldn't authenticate
    }
  }

  const updated = await prisma.examPublicationRequest.findMany({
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

  return NextResponse.json({
    requests: updated,
    productionUrl: getProductionTargetUrl(),
    isProductionRuntime: isCloudProd,
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminOrMentorPermission("canCreateExams");
  if (auth.error) return auth.error;

  if (isCloudProductionRuntime(request.headers.get("host"))) {
    return NextResponse.json(
      { error: "Localhost sync submission runs from local instance only." },
      { status: 400 }
    );
  }

  let body: {
    examId?: string;
    retryRequestId?: string;
    prodUsername?: string;
    prodPassword?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const retryRow = body.retryRequestId
    ? await prisma.examPublicationRequest.findUnique({
        where: { id: body.retryRequestId },
      })
    : null;

  const targetExamId = body.examId || retryRow?.sourceExamId;
  if (!targetExamId) {
    return NextResponse.json({ error: "examId is required" }, { status: 400 });
  }

  const exam = await prisma.exam.findUnique({
    where: { id: targetExamId },
    include: {
      questions: {
        include: { question: true },
        orderBy: { orderIndex: "asc" },
      },
    },
  });

  if (!exam || exam.questions.length === 0) {
    return NextResponse.json(
      { error: "Examination not found or has zero questions." },
      { status: 404 }
    );
  }

  const prodUsername =
    body.prodUsername?.trim() ||
    (auth.session.role === "OWNER"
      ? process.env.OWNER_USERNAME
      : process.env.MENTOR_USERNAME) ||
    process.env.OWNER_USERNAME ||
    "";
  const prodPassword =
    body.prodPassword ||
    (auth.session.role === "OWNER"
      ? process.env.OWNER_PASSWORD
      : process.env.MENTOR_PASSWORD) ||
    process.env.OWNER_PASSWORD ||
    "";

  if (!prodUsername || !prodPassword) {
    return NextResponse.json(
      {
        error:
          "Production credentials required to transfer package securely for Owner approval.",
        needsProductionCredentials: true,
      },
      { status: 400 }
    );
  }

  const packageId = retryRow?.packageId || `pkg-${exam.id}-${randomUUID().slice(0, 8)}`;
  const pkg: ExamSyncPackageBody = normalizeSyncPackage({
    packageId,
    sourceExamId: exam.id,
    sourceOrigin: "localhost",
    submittedBy: auth.session.username,
    submittedRole: auth.session.role,
    exam: {
      titleEn: exam.titleEn,
      titleHi: exam.titleHi,
      descriptionEn: exam.descriptionEn,
      descriptionHi: exam.descriptionHi,
      type: exam.type,
      subjectFilter: exam.subjectFilter,
      examTrack: exam.examTrack,
      difficulty: exam.difficulty,
      durationMinutes: exam.durationMinutes,
      marksPerCorrect: exam.marksPerCorrect,
      negativeMarks: exam.negativeMarks,
      scheduledDate: exam.scheduledDate,
    },
    questions: exam.questions.map((eq, idx) => ({
      sourceQuestionId: eq.questionId,
      sectionName: eq.sectionName,
      orderIndex: typeof eq.orderIndex === "number" ? eq.orderIndex : idx,
      subject: eq.question.subject,
      topic: eq.question.topic,
      difficulty: eq.question.difficulty,
      examTrack: eq.question.examTrack,
      questionEn: eq.question.questionEn,
      questionHi: eq.question.questionHi,
      optionsEn: safeParseOptions(eq.question.optionsEn),
      optionsHi: safeParseOptions(eq.question.optionsHi),
      correctOption: eq.question.correctOption,
      explanationEn: eq.question.explanationEn,
      explanationHi: eq.question.explanationHi,
      explanationImage: eq.question.explanationImage || null,
    })),
  });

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
      { error: `Validation failed before sync: ${validation.errors.join(" ")}` },
      { status: 400 }
    );
  }
  // Diagnostic: measure package and explanation image sizes.
  const packageJson = JSON.stringify(pkg);
  const imageStats = pkg.questions
    .map((q, index) => {
      const image = q.explanationImage || "";
      return {
        question: index + 1,
        type: image.startsWith("data:image/") ? "Base64" :
              image ? "URL" : "No image",
        sizeKB: Math.round(new TextEncoder().encode(image).length / 1024),
      };
    })
    .filter((item) => item.type !== "No image");

  console.log("[SYNC DIAGNOSTIC]", {
    totalQuestions: pkg.questions.length,
    packageSizeMB: (
      new TextEncoder().encode(packageJson).length / (1024 * 1024)
    ).toFixed(2),
    imageCount: imageStats.length,
    totalImageSizeKB: imageStats.reduce((sum, item) => sum + item.sizeKB, 0),
    images: imageStats,
  });
  const checksum = computePackageChecksum(pkg);
  const prodUrl = getProductionTargetUrl();

  try {
    const cookie = await authenticateWithProduction(
      prodUrl,
      prodUsername,
      prodPassword
    );

    const submitRes = await fetch(`${prodUrl}/api/sync/packages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({ package: pkg, checksum }),
    });
    const submitData = await submitRes.json().catch(() => ({}));
    if (!submitRes.ok) {
      throw new Error(
        submitData.error ||
          `Production rejected package (HTTP ${submitRes.status}).`
      );
    }

    const saved = retryRow
      ? await prisma.examPublicationRequest.update({
          where: { id: retryRow.id },
          data: {
            titleEn: exam.titleEn,
            titleHi: exam.titleHi,
            questionCount: pkg.questions.length,
            checksum,
            payloadJson: JSON.stringify(pkg),
            status: submitData.request?.status || "PENDING",
            errorMessage: null,
            retryCount: { increment: 1 },
          },
        })
      : await prisma.examPublicationRequest.create({
          data: {
            packageId,
            sourceExamId: exam.id,
            sourceOrigin: "localhost",
            submittedBy: auth.session.username,
            submittedRole: auth.session.role,
            titleEn: exam.titleEn,
            titleHi: exam.titleHi,
            examType: exam.type,
            examTrack: exam.examTrack,
            difficulty: exam.difficulty,
            durationMinutes: exam.durationMinutes,
            questionCount: pkg.questions.length,
            checksum,
            payloadJson: JSON.stringify(pkg),
            status: submitData.request?.status || "PENDING",
          },
        });

    return NextResponse.json({
      ok: true,
      request: saved,
      productionUrl: prodUrl,
    });
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Transfer to Production failed.";
    const failedRow = retryRow
      ? await prisma.examPublicationRequest.update({
          where: { id: retryRow.id },
          data: {
            titleEn: exam.titleEn,
            titleHi: exam.titleHi,
            questionCount: pkg.questions.length,
            checksum,
            payloadJson: JSON.stringify(pkg),
            status: "FAILED",
            errorMessage: msg,
            retryCount: { increment: 1 },
          },
        })
      : await prisma.examPublicationRequest.create({
          data: {
            packageId,
            sourceExamId: exam.id,
            sourceOrigin: "localhost",
            submittedBy: auth.session.username,
            submittedRole: auth.session.role,
            titleEn: exam.titleEn,
            titleHi: exam.titleHi,
            examType: exam.type,
            examTrack: exam.examTrack,
            difficulty: exam.difficulty,
            durationMinutes: exam.durationMinutes,
            questionCount: pkg.questions.length,
            checksum,
            payloadJson: JSON.stringify(pkg),
            status: "FAILED",
            errorMessage: msg,
          },
        });

    return NextResponse.json(
      { ok: false, error: msg, request: failedRow },
      { status: 502 }
    );
  }
}
