import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import {
  applySyncedEnvelopeToDatabase,
  authorizeSyncActorOnDatabase,
  SYNC_ENTITY_TYPES,
  SyncAuthorizationError,
  SyncConflictError,
  verifyEnvelopeChecksum,
  verifyHmacSignature,
  type ContentSyncEnvelope,
  type SyncEntityType,
} from "@/lib/content-sync";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const rawBody = await request.text();

  const syncSecret = process.env.CONTENT_SYNC_SECRET?.trim();
  const hasConfiguredSecret = Boolean(syncSecret && syncSecret !== "[SENSITIVE]");
  const hasSigHeader = request.headers.has("x-iaf-sync-signature");
  const hasTsHeader = request.headers.has("x-iaf-sync-timestamp");
  const sigHeader = (request.headers.get("x-iaf-sync-signature") || "").trim();
  const tsHeader = (request.headers.get("x-iaf-sync-timestamp") || "").trim();

  let hmacVerified = false;
  if (hasSigHeader || hasTsHeader) {
    if (!hasConfiguredSecret) {
      return NextResponse.json(
        { ok: false, error: "HMAC content sync authentication is not configured on server." },
        { status: 401 }
      );
    }
    if (!sigHeader || !tsHeader) {
      return NextResponse.json(
        { ok: false, error: "Incomplete HMAC content sync authentication headers." },
        { status: 401 }
      );
    }
    hmacVerified = verifyHmacSignature(syncSecret!, tsHeader, rawBody, sigHeader);
    if (!hmacVerified) {
      return NextResponse.json(
        { ok: false, error: "Invalid content sync signature." },
        { status: 401 }
      );
    }
  }

  let session: { userId: string; role: "OWNER" | "CADET" | "MENTOR"; username: string } | null =
    null;

  if (!hmacVerified) {
    const serverSession = await getServerSession();
    if (!serverSession || (serverSession.role !== "OWNER" && serverSession.role !== "MENTOR")) {
      return NextResponse.json(
        { ok: false, error: "Unauthorized content sync request." },
        { status: 401 }
      );
    }
    session = serverSession;
  }

  let parsed: { envelope?: ContentSyncEnvelope };
  try {
    parsed = JSON.parse(rawBody) as { envelope?: ContentSyncEnvelope };
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload." }, { status: 400 });
  }

  const envelope = parsed.envelope;
  if (
    !envelope ||
    envelope.version !== 1 ||
    !SYNC_ENTITY_TYPES.includes(envelope.entityType as SyncEntityType) ||
    !envelope.entityId ||
    !envelope.data ||
    typeof envelope.data !== "object"
  ) {
    return NextResponse.json(
      { ok: false, error: "Incomplete or unsupported content sync envelope." },
      { status: 400 }
    );
  }

  if (!verifyEnvelopeChecksum(envelope)) {
    return NextResponse.json(
      { ok: false, error: "Content sync checksum verification failed." },
      { status: 400 }
    );
  }

  const authCheck = await authorizeSyncActorOnDatabase(envelope, session);
  if (!authCheck.ok) {
    return NextResponse.json(
      { ok: false, error: authCheck.error },
      { status: authCheck.status }
    );
  }

  try {
    const result = await applySyncedEnvelopeToDatabase(envelope, {
      effectiveRole: authCheck.effectiveRole,
      canEditExamContent: authCheck.canEditExamContent,
      canPublishExams: authCheck.canPublishExams,
    });
    return NextResponse.json(result, {
      status: result.deduplicated ? 200 : 201,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Failed to apply synchronized content.";
    if (err instanceof SyncAuthorizationError) {
      return NextResponse.json(
        { ok: false, error: msg },
        { status: err.status, headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }
    if (err instanceof SyncConflictError) {
      return NextResponse.json(
        { ok: false, conflict: true, error: msg },
        { status: 409, headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }
    return NextResponse.json({ ok: false, error: msg }, { status: 400 });
  }
}
