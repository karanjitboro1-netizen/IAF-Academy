import { NextResponse } from "next/server";
import { rollbackPublishedPackage } from "@/lib/exam-sync";
import { requireOwnerSession } from "@/lib/rbac";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireOwnerSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  try {
    const result = await rollbackPublishedPackage(id, auth.session.username);
    return NextResponse.json(result);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Rollback failed.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
