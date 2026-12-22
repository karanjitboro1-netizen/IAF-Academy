import { NextResponse } from "next/server";
import { approveAndPublishPackage } from "@/lib/exam-sync";
import { requireOwnerSession } from "@/lib/rbac";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  try {
    const result = await approveAndPublishPackage(id, auth.session.username);
    if (!result.ok) {
      return NextResponse.json(result, { status: 500 });
    }
    return NextResponse.json(result);
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Failed to publish package.";
    return NextResponse.json(
      { ok: false, status: "FAILED", error: msg },
      { status: 400 }
    );
  }
}
