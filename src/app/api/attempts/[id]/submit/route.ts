import { NextResponse } from "next/server";
import { submitAttemptForSession, type AnswerSnapshotInput } from "@/lib/attempt-service";
import { requireAuthenticated } from "@/lib/rbac";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticated();
  if (auth.error) return auth.error;
  const { session } = auth;

  const { id } = await context.params;
  let body: {
    answers?: AnswerSnapshotInput[];
  } = {};

  try {
    body = await request.json();
  } catch {
    // Allow empty body submission
  }

  try {
    const result = await submitAttemptForSession(session, id, body);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    if (result.alreadySubmitted) {
      return NextResponse.json({
        ok: true,
        attemptId: result.attemptId,
        alreadySubmitted: true,
      });
    }
    return NextResponse.json({
      ok: true,
      attemptId: result.attemptId,
      score: result.score,
      maxScore: result.maxScore,
      percentage: result.percentage,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not submit examination. Please try again." },
      { status: 500 }
    );
  }
}
