import { NextResponse } from "next/server";
import { pauseAttemptForSession, type AnswerSnapshotInput } from "@/lib/attempt-service";
import { getSecuritySettings, requireAuthenticated } from "@/lib/rbac";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticated();
  if (auth.error) return auth.error;

  const { session } = auth;
  const security = await getSecuritySettings();
  const { id } = await context.params;
  let body: {
    currentQuestionIndex?: number;
    remainingSeconds?: number;
    preferredLang?: string;
    answers?: AnswerSnapshotInput[];
  } = {};

  try {
    body = await request.json();
  } catch {
    // allow empty body
  }

  try {
    const result = await pauseAttemptForSession(
      session,
      id,
      body,
      security.allowPauseResume
    );
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    if (result.alreadyPaused) {
      return NextResponse.json({ ok: true, alreadyPaused: true });
    }
    return NextResponse.json({
      ok: true,
      isPaused: true,
      remainingSeconds: result.remainingSeconds,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not pause examination. Please try again." },
      { status: 500 }
    );
  }
}
