import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnerSession } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const requests = await prisma.examPublicationRequest.findMany({
    select: {
      id: true,
      packageId: true,
      sourceExamId: true,
      sourceOrigin: true,
      submittedBy: true,
      submittedRole: true,
      titleEn: true,
      titleHi: true,
      examType: true,
      examTrack: true,
      difficulty: true,
      durationMinutes: true,
      questionCount: true,
      checksum: true,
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
    take: 100,
  });

  return NextResponse.json({
    requests,
  });
}
