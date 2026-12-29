import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnerSession } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const reqRow = await prisma.examPublicationRequest.findUnique({
    where: { id },
    select: {
      id: true,
      questionCount: true,
      payloadJson: true,
    },
  });

  if (!reqRow) {
    return NextResponse.json(
      { error: "Publication request not found." },
      { status: 404 }
    );
  }

  let previewQuestions: Array<{
    subject: string;
    topic: string;
    questionEn: string;
    questionHi: string;
    explanationEn: string;
    explanationImage: string | null;
  }> = [];

  try {
    const parsed = JSON.parse(reqRow.payloadJson);
    if (Array.isArray(parsed?.questions)) {
      previewQuestions = parsed.questions
        .slice(0, 10)
        .map((q: Record<string, string | null>) => ({
          subject: q.subject || "",
          topic: q.topic || "",
          questionEn: q.questionEn || "",
          questionHi: q.questionHi || "",
          explanationEn: q.explanationEn || "",
          explanationImage: q.explanationImage || null,
        }));
    }
  } catch {
    previewQuestions = [];
  }

  return NextResponse.json(
    {
      id: reqRow.id,
      questionCount: reqRow.questionCount,
      previewQuestions,
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
      },
    }
  );
}
