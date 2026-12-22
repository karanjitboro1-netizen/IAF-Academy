import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnerSession } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const requests = await prisma.examPublicationRequest.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({
    requests: requests.map((r) => {
      let previewQuestions: Array<{
        subject: string;
        topic: string;
        questionEn: string;
        questionHi: string;
        explanationEn: string;
        explanationImage: string | null;
      }> = [];
      try {
        const parsed = JSON.parse(r.payloadJson);
        if (Array.isArray(parsed?.questions)) {
          previewQuestions = parsed.questions.slice(0, 10).map((q: Record<string, string | null>) => ({
            subject: q.subject || "",
            topic: q.topic || "",
            questionEn: q.questionEn || "",
            questionHi: q.questionHi || "",
            explanationEn: q.explanationEn || "",
            explanationImage: q.explanationImage || null,
          }));
        }
      } catch {}
      return {
        id: r.id,
        packageId: r.packageId,
        sourceExamId: r.sourceExamId,
        sourceOrigin: r.sourceOrigin,
        submittedBy: r.submittedBy,
        submittedRole: r.submittedRole,
        titleEn: r.titleEn,
        titleHi: r.titleHi,
        examType: r.examType,
        examTrack: r.examTrack,
        difficulty: r.difficulty,
        durationMinutes: r.durationMinutes,
        questionCount: r.questionCount,
        checksum: r.checksum,
        status: r.status,
        publishedExamId: r.publishedExamId,
        approvedBy: r.approvedBy,
        approvedAt: r.approvedAt,
        publishedAt: r.publishedAt,
        notifiedCount: r.notifiedCount,
        errorMessage: r.errorMessage,
        retryCount: r.retryCount,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
        previewQuestions,
      };
    }),
  });
}
