import { NextResponse } from "next/server";
import { getMentorPermissionsForUser } from "@/lib/accounts";
import { startExamAttemptForSession } from "@/lib/attempt-service";
import { requireAuthenticated } from "@/lib/rbac";

export async function POST(request: Request) {
  const auth = await requireAuthenticated();
  if (auth.error) return auth.error;

  const { session } = auth;
  if (session.role === "MENTOR") {
    const permissions = await getMentorPermissionsForUser(session.userId);
    if (!permissions.canTakeExams) {
      return NextResponse.json(
        { error: "Forbidden: Mentor exam taking is disabled by Owner." },
        { status: 403 }
      );
    }
  }

  let body: {
    examId?: string;
    forceNew?: boolean;
    preferredLang?: string;
    clientRequestId?: string;
    isRetry?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.examId) {
    return NextResponse.json({ error: "examId is required" }, { status: 400 });
  }

  try {
    const result = await startExamAttemptForSession(session, {
      examId: body.examId,
      forceNew: body.forceNew,
      preferredLang: body.preferredLang,
      clientRequestId: body.clientRequestId,
      isRetry: Boolean(body.isRetry),
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({
      attemptId: result.attemptId,
      resumed: result.resumed,
    });
  } catch {
    return NextResponse.json(
      { error: "Server error while starting examination. Please try again." },
      { status: 500 }
    );
  }
}
