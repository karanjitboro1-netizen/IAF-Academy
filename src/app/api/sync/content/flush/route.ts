import { NextResponse } from "next/server";
import {
  flushPendingContentSyncs,
  type SyncEntityType,
} from "@/lib/content-sync";
import { isCloudProductionRuntime } from "@/lib/exam-sync";
import { requireAdminOrMentorPermission } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await requireAdminOrMentorPermission([
    "canCreateExams",
    "canEditExams",
    "canPublishExams",
    "canManageQuestions",
  ]);
  if (auth.error) return auth.error;

  if (isCloudProductionRuntime(request.headers.get("host"))) {
    return NextResponse.json(
      { ok: true, skippedReason: "cloud-production-runtime", synced: 0, failed: 0, pending: 0 },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }

  let ignoreBackoff = true;
  let retryConflicts = false;
  try {
    const body = (await request.json().catch(() => ({}))) as {
      ignoreBackoff?: boolean;
      retryConflicts?: boolean;
    };
    if (typeof body.ignoreBackoff === "boolean") {
      ignoreBackoff = body.ignoreBackoff;
    }
    if (typeof body.retryConflicts === "boolean") {
      retryConflicts = body.retryConflicts;
    }
  } catch {
    // Use defaults
  }

  let allowedEntityTypes: SyncEntityType[] | undefined;
  if (auth.session.role === "MENTOR") {
    allowedEntityTypes = [];
    if (auth.permissions.canManageQuestions) {
      allowedEntityTypes.push("QUESTION");
    }
    if (
      auth.permissions.canCreateExams ||
      auth.permissions.canEditExams ||
      auth.permissions.canPublishExams
    ) {
      allowedEntityTypes.push("EXAM");
    }
  }

  const result = await flushPendingContentSyncs({
    ignoreBackoff,
    retryConflicts,
    allowedEntityTypes,
  });
  return NextResponse.json(
    {
      ok: result.failed === 0,
      ...result,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
