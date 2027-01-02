import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import http from "node:http";
import https from "node:https";
import { revalidatePath } from "next/cache";
import { DEFAULT_MENTOR_PERMISSIONS } from "@/lib/accounts";
import { prisma } from "@/lib/db";
import { bumpCatalogVersion, isCloudProductionRuntime } from "@/lib/exam-sync";
import { sendExamPublishedNotifications } from "@/lib/push";
import { validateExamPackage } from "@/lib/exam-validation";
import { validateExplanationImage } from "@/lib/exam-validation";
import type { UserRole } from "@/lib/auth";

export const SYNC_ENTITY_TYPES = [
  "QUESTION",
  "EXAM",
  "MOTTO",
  "COMMAND",
  "AIRCRAFT",
  "RANK",
  "OPERATION",
  "ROADMAP",
  "SETTINGS",
] as const;

export type SyncEntityType = (typeof SYNC_ENTITY_TYPES)[number];

export type SyncStatusCode = "PENDING" | "SYNCING" | "SYNCED" | "FAILED";

export interface SyncActor {
  username: string;
  role: UserRole;
}

export interface ContentSyncEnvelope {
  version: 1;
  idempotencyKey: string;
  entityType: SyncEntityType;
  entityId: string;
  action: "UPSERT";
  actorUsername: string;
  actorRole: "OWNER" | "MENTOR";
  title: string;
  sourceUpdatedAt?: string | null;
  sourceRevision?: string;
  data: Record<string, unknown>;
  checksum: string;
}

export interface SyncDispatchSummary {
  triggered: boolean;
  skippedReason?: string;
  status: SyncStatusCode | "SKIPPED";
  total: number;
  synced: number;
  pending: number;
  failed: number;
  lastError: string | null;
}

const DEFAULT_PROD_URL = "https://iaf-prep.vercel.app";

const OWNER_ONLY_MODULES = new Set<SyncEntityType>([
  "MOTTO",
  "COMMAND",
  "AIRCRAFT",
  "RANK",
  "OPERATION",
  "ROADMAP",
  "SETTINGS",
]);

const AIRCRAFT_STRING_FIELDS = [
  "category",
  "nameEn",
  "nameHi",
  "roleEn",
  "roleHi",
  "origin",
  "factEn",
  "factHi",
  "officialNameEn",
  "officialNameHi",
  "manufacturerEn",
  "manufacturerHi",
  "firstFlight",
  "iafInduction",
  "aircraftGeneration",
  "natoReportingName",
  "length",
  "wingspan",
  "height",
  "emptyWeight",
  "maximumTakeoffWeight",
  "crewCapacity",
  "engineName",
  "engineManufacturer",
  "numberOfEngines",
  "maximumSpeed",
  "range",
  "serviceCeiling",
  "radarNameType",
  "navigationSystem",
  "cockpitTechnology",
  "flightControlSystem",
  "specialTechnologiesEn",
  "specialTechnologiesHi",
  "developmentHistoryEn",
  "developmentHistoryHi",
  "firstFlightDetailsEn",
  "firstFlightDetailsHi",
  "developmentCountry",
  "indianServiceHistoryEn",
  "indianServiceHistoryHi",
  "manufacturingInIndiaEn",
  "manufacturingInIndiaHi",
  "iafRoleEn",
  "iafRoleHi",
  "iafIntroductionYear",
  "indianManufacturerEn",
  "indianManufacturerHi",
  "indigenousComponentsEn",
  "indigenousComponentsHi",
  "importantFactsEn",
  "importantFactsHi",
  "armamentOverviewEn",
  "armamentOverviewHi",
] as const;

const cachedCookies = new Map<string, { cookie: string; expiresAt: number }>();
let flushInFlightPromise: Promise<SyncDispatchSummary> | null = null;
let syncDispatchTail: Promise<void> = Promise.resolve();
let syncQueueWriteTail: Promise<void> = Promise.resolve();

async function withSerializedChain<T>(
  tail: "dispatch" | "queue",
  fn: () => Promise<T>
): Promise<T> {
  const prev = tail === "dispatch" ? syncDispatchTail : syncQueueWriteTail;
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = prev.then(
    () => next,
    () => next
  );
  if (tail === "dispatch") {
    syncDispatchTail = chained;
  } else {
    syncQueueWriteTail = chained;
  }
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}

export class SyncConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SyncConflictError";
  }
}

export class SyncAuthorizationError extends Error {
  status: number;
  constructor(message: string, status = 403) {
    super(message);
    this.name = "SyncAuthorizationError";
    this.status = status;
  }
}

export function normalizeIsoTimestamp(value?: Date | string | null): string | null {
  if (value === undefined || value === null) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export function parseIsoTimestamp(raw: unknown): Date | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function getProductionSyncBaseUrl(): string {
  const raw =
    process.env.PRODUCTION_SYNC_URL ||
    process.env.NEXT_PUBLIC_PRODUCTION_URL ||
    DEFAULT_PROD_URL;
  return raw.trim().replace(/\/+$/, "");
}

function stableSortValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stableSortValue);
  }
  if (value && typeof value === "object" && !(value instanceof Date)) {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      if (record[key] !== undefined) {
        sorted[key] = stableSortValue(record[key]);
      }
    }
    return sorted;
  }
  return value;
}

export function stableStringify(value: unknown): string {
  return JSON.stringify(stableSortValue(value));
}

export function computeEnvelopeChecksum(
  envelope: Omit<ContentSyncEnvelope, "checksum" | "idempotencyKey">
): string {
  const canonical = stableStringify({
    version: envelope.version,
    entityType: envelope.entityType,
    entityId: envelope.entityId,
    action: envelope.action,
    actorUsername: envelope.actorUsername,
    actorRole: envelope.actorRole,
    sourceUpdatedAt: envelope.sourceUpdatedAt ?? null,
    sourceRevision: envelope.sourceRevision ?? null,
    data: envelope.data,
  });
  return createHash("sha256").update(canonical, "utf8").digest("hex");
}

export function buildEnvelope(input: {
  entityType: SyncEntityType;
  entityId: string;
  actor: SyncActor;
  title: string;
  sourceUpdatedAt?: Date | string | null;
  sourceRevision?: string | number | null;
  data: Record<string, unknown>;
}): ContentSyncEnvelope {
  const actorRole: "OWNER" | "MENTOR" =
    input.actor.role === "MENTOR" ? "MENTOR" : "OWNER";
  const normalizedUpdatedAt = normalizeIsoTimestamp(input.sourceUpdatedAt);
  const normalizedRevision =
    input.sourceRevision !== undefined &&
    input.sourceRevision !== null &&
    String(input.sourceRevision).trim()
      ? String(input.sourceRevision).trim()
      : normalizedUpdatedAt || "0";

  const base = {
    version: 1 as const,
    entityType: input.entityType,
    entityId: String(input.entityId),
    action: "UPSERT" as const,
    actorUsername: String(input.actor.username || actorRole.toLowerCase()).trim(),
    actorRole,
    title: String(input.title || input.entityType).trim().slice(0, 200),
    sourceUpdatedAt: normalizedUpdatedAt,
    sourceRevision: normalizedRevision,
    data: stableSortValue(input.data) as Record<string, unknown>,
  };
  const checksum = computeEnvelopeChecksum(base);
  const revDigest = createHash("sha256")
    .update(normalizedRevision, "utf8")
    .digest("hex")
    .slice(0, 12);
  const idempotencyKey = `${base.entityType}:${base.entityId}:${checksum.slice(0, 12)}:${revDigest}`;
  return {
    ...base,
    idempotencyKey,
    checksum,
  };
}

export function verifyEnvelopeChecksum(envelope: ContentSyncEnvelope): boolean {
  if (!/^[a-f0-9]{64}$/i.test(envelope.checksum || "")) return false;
  const expected = computeEnvelopeChecksum({
    version: 1,
    entityType: envelope.entityType,
    entityId: envelope.entityId,
    action: "UPSERT",
    actorUsername: envelope.actorUsername,
    actorRole: envelope.actorRole,
    title: envelope.title,
    sourceUpdatedAt: envelope.sourceUpdatedAt ?? null,
    sourceRevision: envelope.sourceRevision ?? undefined,
    data: envelope.data,
  });
  return timingSafeEqual(
    Buffer.from(expected, "hex"),
    Buffer.from(envelope.checksum.toLowerCase(), "hex")
  );
}

export function computeHmacSignature(
  secret: string,
  timestamp: string,
  rawBody: string
): string {
  return createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`, "utf8")
    .digest("hex");
}

export function verifyHmacSignature(
  secret: string,
  timestamp: string,
  rawBody: string,
  signatureHex: string
): boolean {
  if (!secret || !/^\d+$/.test(timestamp) || !/^[a-f0-9]{64}$/i.test(signatureHex)) {
    return false;
  }
  const ageMs = Math.abs(Date.now() - Number(timestamp));
  if (!Number.isFinite(ageMs) || ageMs > 5 * 60 * 1000) {
    return false;
  }
  const expected = computeHmacSignature(secret, timestamp, rawBody);
  return timingSafeEqual(
    Buffer.from(expected, "hex"),
    Buffer.from(signatureHex.toLowerCase(), "hex")
  );
}

function isLocalHostname(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h === "localhost" || h === "127.0.0.1" || h === "::1" || h === "[::1]";
}

/**
 * Uses node:https with family: 4 on HTTPS endpoints to avoid dual-stack IPv6
 * connect timeouts on Windows while keeping full TLS verification.
 */
function requestJson(
  urlStr: string,
  options: {
    method: "GET" | "POST";
    headers?: Record<string, string>;
    body?: string;
    timeoutMs?: number;
  }
): Promise<{ status: number; headers: http.IncomingHttpHeaders; text: string }> {
  const parsed = new URL(urlStr);
  const isHttps = parsed.protocol === "https:";
  const mod = isHttps ? https : http;

  return new Promise((resolve, reject) => {
    const req = mod.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || (isHttps ? 443 : 80),
        path: `${parsed.pathname}${parsed.search}`,
        method: options.method,
        timeout: options.timeoutMs ?? 15000,
        ...(isHttps ? { family: 4 } : {}),
        headers: {
          ...(options.headers || {}),
          ...(options.body
            ? { "Content-Length": String(Buffer.byteLength(options.body, "utf8")) }
            : {}),
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => {
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            text: Buffer.concat(chunks).toString("utf8"),
          });
        });
      }
    );
    req.on("timeout", () => {
      req.destroy(new Error(`Sync request timeout after ${options.timeoutMs ?? 15000}ms`));
    });
    req.on("error", reject);
    if (options.body) {
      req.write(options.body, "utf8");
    }
    req.end();
  });
}

async function getProductionSessionCookie(
  prodUrl: string,
  forceRefresh = false
): Promise<string> {
  const cached = cachedCookies.get(prodUrl);
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return cached.cookie;
  }

  const username = process.env.OWNER_USERNAME?.trim() || "";
  const password = process.env.OWNER_PASSWORD || "";
  if (!username || !password || username === "[SENSITIVE]" || password === "[SENSITIVE]") {
    throw new Error(
      "Server sync authentication is not configured (set CONTENT_SYNC_SECRET or OWNER credentials in local .env)."
    );
  }

  const loginRes = await requestJson(`${prodUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password, expectedRole: "OWNER" }),
    timeoutMs: 15000,
  });

  if (loginRes.status < 200 || loginRes.status >= 300) {
    let errMsg = `Production login failed (HTTP ${loginRes.status}).`;
    try {
      const parsed = JSON.parse(loginRes.text) as { error?: string };
      if (parsed.error) errMsg = parsed.error;
    } catch {
      // Keep generic message
    }
    throw new Error(errMsg);
  }

  const rawCookie = loginRes.headers["set-cookie"];
  const cookieHeader = Array.isArray(rawCookie)
    ? rawCookie.join("; ")
    : rawCookie || "";
  const match = cookieHeader.match(/iaf_academy_session=[^;]+/);
  if (!match) {
    throw new Error("Production did not return an authenticated session cookie.");
  }

  cachedCookies.set(prodUrl, {
    cookie: match[0],
    expiresAt: Date.now() + 10 * 60 * 1000,
  });
  return match[0];
}

// ---------- Record Serializers (Whitelist Content Fields Only; Zero Cadet PII/Attempts) ----------

export function sanitizeQuestionRecord(q: {
  id: string;
  subject: string;
  topic: string;
  difficulty: string;
  examTrack: string;
  questionEn: string;
  questionHi: string;
  optionsEn: string;
  optionsHi: string;
  correctOption: number;
  explanationEn: string;
  explanationHi: string;
  explanationImage: string | null;
  isActive: boolean;
  updatedAt?: Date | string | null;
}) {
  return {
    id: q.id,
    subject: q.subject,
    topic: q.topic,
    difficulty: q.difficulty,
    examTrack: q.examTrack,
    questionEn: q.questionEn,
    questionHi: q.questionHi,
    optionsEn: q.optionsEn,
    optionsHi: q.optionsHi,
    correctOption: q.correctOption,
    explanationEn: q.explanationEn,
    explanationHi: q.explanationHi,
    explanationImage: q.explanationImage ?? null,
    isActive: Boolean(q.isActive),
    updatedAt: normalizeIsoTimestamp(q.updatedAt),
  };
}

export async function buildQuestionEnvelope(
  questionId: string,
  actor: SyncActor
): Promise<ContentSyncEnvelope | null> {
  const q = await prisma.question.findUnique({ where: { id: questionId } });
  if (!q) return null;
  return buildEnvelope({
    entityType: "QUESTION",
    entityId: q.id,
    actor,
    title: `${q.subject}: ${q.topic || q.questionEn.slice(0, 60)}`,
    sourceUpdatedAt: q.updatedAt,
    data: sanitizeQuestionRecord(q),
  });
}

export async function buildExamEnvelope(
  examId: string,
  actor: SyncActor
): Promise<ContentSyncEnvelope | null> {
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: {
      questions: {
        include: { question: true },
        orderBy: { orderIndex: "asc" },
      },
    },
  });
  if (!exam) return null;

  return buildEnvelope({
    entityType: "EXAM",
    entityId: exam.id,
    actor,
    title: exam.titleEn,
    sourceUpdatedAt: exam.updatedAt,
    data: {
      exam: {
        id: exam.id,
        titleEn: exam.titleEn,
        titleHi: exam.titleHi,
        descriptionEn: exam.descriptionEn,
        descriptionHi: exam.descriptionHi,
        type: exam.type,
        subjectFilter: exam.subjectFilter,
        examTrack: exam.examTrack,
        difficulty: exam.difficulty,
        durationMinutes: exam.durationMinutes,
        marksPerCorrect: exam.marksPerCorrect,
        negativeMarks: exam.negativeMarks,
        scheduledDate: exam.scheduledDate,
        isPublished: Boolean(exam.isPublished),
        updatedAt: normalizeIsoTimestamp(exam.updatedAt),
      },
      questions: exam.questions.map((eq) => ({
        id: eq.id,
        sectionName: eq.sectionName,
        orderIndex: eq.orderIndex,
        question: sanitizeQuestionRecord(eq.question),
      })),
    },
  });
}

export async function buildMottoEnvelope(
  itemId: string,
  actor: SyncActor
): Promise<ContentSyncEnvelope | null> {
  const item = await prisma.iafOverviewItem.findUnique({ where: { id: itemId } });
  if (!item) return null;
  return buildEnvelope({
    entityType: "MOTTO",
    entityId: item.id,
    actor,
    title: item.titleEn,
    sourceUpdatedAt: item.updatedAt,
    data: {
      id: item.id,
      key: item.key,
      titleEn: item.titleEn,
      titleHi: item.titleHi,
      contentEn: item.contentEn,
      contentHi: item.contentHi,
      sanskritText: item.sanskritText,
      sortOrder: item.sortOrder,
      isActive: Boolean(item.isActive),
    },
  });
}

export async function buildCommandEnvelope(
  itemId: string,
  actor: SyncActor
): Promise<ContentSyncEnvelope | null> {
  const item = await prisma.iafCommand.findUnique({ where: { id: itemId } });
  if (!item) return null;
  return buildEnvelope({
    entityType: "COMMAND",
    entityId: item.id,
    actor,
    title: item.nameEn,
    sourceUpdatedAt: item.updatedAt,
    data: {
      id: item.id,
      key: item.key,
      nameEn: item.nameEn,
      nameHi: item.nameHi,
      hqEn: item.hqEn,
      hqHi: item.hqHi,
      typeEn: item.typeEn,
      typeHi: item.typeHi,
      sortOrder: item.sortOrder,
      isActive: Boolean(item.isActive),
    },
  });
}

export async function buildAircraftEnvelope(
  itemId: string,
  actor: SyncActor
): Promise<ContentSyncEnvelope | null> {
  const item = await prisma.iafKnowledgeItem.findUnique({
    where: { id: itemId },
    include: { photos: { orderBy: { sortOrder: "asc" } } },
  });
  if (!item) return null;

  const baseData: Record<string, unknown> = {
    id: item.id,
    imageUrl: item.imageUrl ?? null,
    photos: item.photos.map((p) => ({
      id: p.id,
      imageUrl: p.imageUrl,
      sortOrder: p.sortOrder,
    })),
  };
  for (const field of AIRCRAFT_STRING_FIELDS) {
    baseData[field] = item[field];
  }

  return buildEnvelope({
    entityType: "AIRCRAFT",
    entityId: item.id,
    actor,
    title: item.nameEn,
    sourceUpdatedAt: item.updatedAt,
    data: baseData,
  });
}

export async function buildRankEnvelope(
  itemId: string,
  actor: SyncActor
): Promise<ContentSyncEnvelope | null> {
  const item = await prisma.iafRank.findUnique({ where: { id: itemId } });
  if (!item) return null;
  return buildEnvelope({
    entityType: "RANK",
    entityId: item.id,
    actor,
    title: item.rankEn,
    sourceUpdatedAt: item.updatedAt,
    data: {
      id: item.id,
      key: item.key,
      rankEn: item.rankEn,
      rankHi: item.rankHi,
      category: item.category,
      equivalentEn: item.equivalentEn,
      sortOrder: item.sortOrder,
      isActive: Boolean(item.isActive),
    },
  });
}

export async function buildOperationEnvelope(
  itemId: string,
  actor: SyncActor
): Promise<ContentSyncEnvelope | null> {
  const item = await prisma.iafOperation.findUnique({ where: { id: itemId } });
  if (!item) return null;
  return buildEnvelope({
    entityType: "OPERATION",
    entityId: item.id,
    actor,
    title: item.titleEn,
    sourceUpdatedAt: item.updatedAt,
    data: {
      id: item.id,
      key: item.key,
      category: item.category,
      year: item.year,
      titleEn: item.titleEn,
      titleHi: item.titleHi,
      descEn: item.descEn,
      descHi: item.descHi,
      operationCategory: item.operationCategory,
      backgroundEn: item.backgroundEn,
      backgroundHi: item.backgroundHi,
      objectiveEn: item.objectiveEn,
      objectiveHi: item.objectiveHi,
      roleEn: item.roleEn,
      roleHi: item.roleHi,
      significanceEn: item.significanceEn,
      significanceHi: item.significanceHi,
      factsJson: item.factsJson,
      datesJson: item.datesJson,
      heroesJson: item.heroesJson,
      relatedOperationsJson: item.relatedOperationsJson,
      coverImageUrl: item.coverImageUrl ?? null,
      galleryJson: item.galleryJson,
      sourcesJson: item.sourcesJson,
      status: item.status,
      isFeatured: Boolean(item.isFeatured),
      sortOrder: item.sortOrder,
      isActive: Boolean(item.isActive),
    },
  });
}

export async function buildRoadmapEnvelope(
  itemId: string,
  actor: SyncActor
): Promise<ContentSyncEnvelope | null> {
  const item = await prisma.iafRoadmapItem.findUnique({ where: { id: itemId } });
  if (!item) return null;
  return buildEnvelope({
    entityType: "ROADMAP",
    entityId: item.id,
    actor,
    title: item.stageEn,
    sourceUpdatedAt: item.updatedAt,
    data: {
      id: item.id,
      key: item.key,
      stageEn: item.stageEn,
      stageHi: item.stageHi,
      descEn: item.descEn,
      descHi: item.descHi,
      eligibility: item.eligibility,
      ageCriteria: item.ageCriteria,
      educationQualification: item.educationQualification,
      selectionProcess: item.selectionProcess,
      preparationGuidance: item.preparationGuidance,
      imageUrl: item.imageUrl ?? null,
      sortOrder: item.sortOrder,
      isActive: Boolean(item.isActive),
    },
  });
}

export async function buildSettingsEnvelope(
  actor: SyncActor
): Promise<ContentSyncEnvelope | null> {
  const setting = await prisma.siteSetting.findUnique({ where: { id: "default" } });
  if (!setting) return null;
  return buildEnvelope({
    entityType: "SETTINGS",
    entityId: "default",
    actor,
    title: `Cadet Settings (${setting.cadetName})`,
    sourceUpdatedAt: setting.updatedAt,
    data: {
      id: "default",
      cadetName: setting.cadetName,
      targetGoal: setting.targetGoal,
      defaultLanguage: setting.defaultLanguage,
      welcomeMessageEn: setting.welcomeMessageEn,
      welcomeMessageHi: setting.welcomeMessageHi,
    },
  });
}

// ---------- Local Outbox Queue & HTTPS Dispatcher ----------

export function shouldAutoSyncFromCurrentRuntime(request?: Request): {
  allowed: boolean;
  reason?: string;
} {
  const host = request?.headers.get("host") || null;
  if (isCloudProductionRuntime(host)) {
    return { allowed: false, reason: "cloud-production-runtime" };
  }
  if (request?.headers.get("x-iaf-sync-replay") === "1") {
    return { allowed: false, reason: "sync-replay-guard" };
  }
  if (process.env.DISABLE_AUTO_SYNC === "1") {
    return { allowed: false, reason: "auto-sync-disabled" };
  }

  const prodUrl = getProductionSyncBaseUrl();
  try {
    const targetHost = new URL(prodUrl).hostname;
    if (isLocalHostname(targetHost) && process.env.ALLOW_LOCAL_SYNC_TARGET !== "1") {
      return { allowed: false, reason: "loopback-target-blocked" };
    }
    if (host && targetHost === host.split(":")[0].toLowerCase()) {
      return { allowed: false, reason: "same-host-loop-blocked" };
    }
  } catch {
    return { allowed: false, reason: "invalid-production-url" };
  }

  return { allowed: true };
}

async function sendEnvelopeToProduction(
  envelope: ContentSyncEnvelope,
  prodUrl: string
): Promise<{
  ok: boolean;
  deduplicated?: boolean;
  conflict?: boolean;
  statusCode: number;
  error?: string;
}> {
  const rawBody = JSON.stringify({ envelope });
  const syncSecret = process.env.CONTENT_SYNC_SECRET?.trim();

  async function doPost(cookie?: string) {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "x-iaf-sync-replay": "1",
    };
    if (syncSecret && syncSecret !== "[SENSITIVE]") {
      const ts = String(Date.now());
      headers["x-iaf-sync-timestamp"] = ts;
      headers["x-iaf-sync-signature"] = computeHmacSignature(syncSecret, ts, rawBody);
    }
    if (cookie) {
      headers.Cookie = cookie;
    }

    return requestJson(`${prodUrl}/api/sync/content`, {
      method: "POST",
      headers,
      body: rawBody,
      timeoutMs: 20000,
    });
  }

  let cookie: string | undefined;
  if (!syncSecret || syncSecret === "[SENSITIVE]") {
    cookie = await getProductionSessionCookie(prodUrl, false);
  }

  let res = await doPost(cookie);
  if ((res.status === 401 || res.status === 403) && cookie) {
    // Session cookie may have expired; refresh once and retry
    cookie = await getProductionSessionCookie(prodUrl, true);
    res = await doPost(cookie);
  }

  let parsed: {
    ok?: boolean;
    deduplicated?: boolean;
    conflict?: boolean;
    error?: string;
  } = {};
  try {
    parsed = JSON.parse(res.text) as {
      ok?: boolean;
      deduplicated?: boolean;
      conflict?: boolean;
      error?: string;
    };
  } catch {
    // Non-JSON error response
  }

  if (res.status >= 200 && res.status < 300 && parsed.ok) {
    return {
      ok: true,
      deduplicated: Boolean(parsed.deduplicated),
      statusCode: res.status,
    };
  }

  return {
    ok: false,
    conflict: res.status === 409 || Boolean(parsed.conflict),
    statusCode: res.status,
    error:
      parsed.error ||
      `Production sync failed (HTTP ${res.status || "network"}).`,
  };
}

export async function dispatchQueuedItemById(queueItemId: string): Promise<{
  status: SyncStatusCode;
  error: string | null;
}> {
  // Atomic claim so overlapping callers never double-dispatch the same queue row
  const claim = await prisma.contentSyncItem.updateMany({
    where: {
      id: queueItemId,
      status: { in: ["PENDING", "FAILED"] },
    },
    data: { status: "SYNCING" },
  });

  const row = await prisma.contentSyncItem.findUnique({
    where: { id: queueItemId },
  });

  if (!row) {
    return { status: "FAILED", error: "Sync queue item not found." };
  }

  if (claim.count === 0) {
    return {
      status: (row.status as SyncStatusCode) || "FAILED",
      error: row.status === "SYNCED" ? null : row.lastError ?? null,
    };
  }

  try {
    const envelope = JSON.parse(row.payloadJson) as ContentSyncEnvelope;
    const prodUrl = getProductionSyncBaseUrl();
    const res = await sendEnvelopeToProduction(envelope, prodUrl);

    if (res.ok) {
      await prisma.contentSyncItem.update({
        where: { id: row.id },
        data: {
          status: "SYNCED",
          syncedAt: new Date(),
          lastError: null,
          nextRetryAt: null,
        },
      });
      return { status: "SYNCED", error: null };
    }

    const rawError = res.error || "Unknown sync error";
    const errText = (
      res.conflict && !rawError.startsWith("CONFLICT:")
        ? `CONFLICT: ${rawError}`
        : rawError
    ).slice(0, 1000);
    const nextRetryCount = row.retryCount + 1;
    const backoffMs = Math.min(15 * 60_000, 15_000 * 2 ** Math.min(6, row.retryCount));

    await prisma.contentSyncItem.update({
      where: { id: row.id },
      data: {
        status: "FAILED",
        retryCount: nextRetryCount,
        lastError: errText,
        // Conflicts require human review or a newer local edit rather than backoff retries
        nextRetryAt: res.conflict ? null : new Date(Date.now() + backoffMs),
      },
    });
    return { status: "FAILED", error: errText };
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Network error during sync.";
    const nextRetryCount = row.retryCount + 1;
    const backoffMs = Math.min(15 * 60_000, 15_000 * 2 ** Math.min(6, row.retryCount));
    const errText = msg.slice(0, 1000);

    await prisma.contentSyncItem.update({
      where: { id: row.id },
      data: {
        status: "FAILED",
        retryCount: nextRetryCount,
        lastError: errText,
        nextRetryAt: new Date(Date.now() + backoffMs),
      },
    });
    return { status: "FAILED", error: errText };
  }
}

export async function enqueueAndSyncEnvelopes(
  envelopes: Array<ContentSyncEnvelope | null | undefined>,
  request?: Request
): Promise<SyncDispatchSummary> {
  const validEnvelopes = envelopes.filter((e): e is ContentSyncEnvelope => Boolean(e));
  if (validEnvelopes.length === 0) {
    return {
      triggered: false,
      skippedReason: "no-payload",
      status: "SKIPPED",
      total: 0,
      synced: 0,
      pending: 0,
      failed: 0,
      lastError: null,
    };
  }

  const gate = shouldAutoSyncFromCurrentRuntime(request);
  if (!gate.allowed) {
    return {
      triggered: false,
      skippedReason: gate.reason,
      status: "SKIPPED",
      total: validEnvelopes.length,
      synced: 0,
      pending: 0,
      failed: 0,
      lastError: null,
    };
  }

  const queuedIds = await withSerializedChain("queue", async () => {
    const ids: string[] = [];
    for (const env of validEnvelopes) {
      const row = await prisma.$transaction(async (tx) => {
        // Delete older unsent PENDING/FAILED snapshots for the exact same entity so stale edits
        // are replaced cleanly without inflating SYNCED counts.
        await tx.contentSyncItem.deleteMany({
          where: {
            entityType: env.entityType,
            entityId: env.entityId,
            status: { in: ["PENDING", "FAILED"] },
            idempotencyKey: { not: env.idempotencyKey },
          },
        });

        const existing = await tx.contentSyncItem.findUnique({
          where: { idempotencyKey: env.idempotencyKey },
          select: { id: true, status: true },
        });

        if (existing) {
          return tx.contentSyncItem.update({
            where: { id: existing.id },
            data: {
              title: env.title,
              payloadJson: JSON.stringify(env),
              actorUsername: env.actorUsername,
              actorRole: env.actorRole,
              // Reset FAILED (and un-stuck non-SYNCED) items back to PENDING on explicit re-save
              ...(existing.status === "SYNCED"
                ? {}
                : { status: "PENDING", nextRetryAt: null }),
            },
          });
        }

        return tx.contentSyncItem.create({
          data: {
            idempotencyKey: env.idempotencyKey,
            entityType: env.entityType,
            entityId: env.entityId,
            action: env.action,
            actorUsername: env.actorUsername,
            actorRole: env.actorRole,
            title: env.title,
            checksum: env.checksum,
            payloadJson: JSON.stringify(env),
            status: "PENDING",
          },
        });
      });

      if (row.status !== "SYNCED") {
        ids.push(row.id);
      }
    }
    return ids;
  });

  // Serialize HTTP dispatch behind any active flush/dispatch so local edits cannot arrive out of order
  return withSerializedChain("dispatch", async () => {
    let synced = validEnvelopes.length - queuedIds.length;
    let pending = 0;
    let failed = 0;
    let lastError: string | null = null;

    for (const id of queuedIds) {
      const res = await dispatchQueuedItemById(id);
      if (res.status === "SYNCED") {
        synced += 1;
      } else if (res.status === "PENDING" || res.status === "SYNCING") {
        pending += 1;
      } else {
        failed += 1;
        lastError = res.error;
      }
    }

    return {
      triggered: true,
      status: failed > 0 ? "FAILED" : pending > 0 ? "PENDING" : "SYNCED",
      total: validEnvelopes.length,
      synced,
      pending,
      failed,
      lastError,
    };
  });
}

export async function flushPendingContentSyncs(options?: {
  ignoreBackoff?: boolean;
  maxItems?: number;
  allowedEntityTypes?: SyncEntityType[];
  retryConflicts?: boolean;
}): Promise<SyncDispatchSummary> {
  const gate = shouldAutoSyncFromCurrentRuntime();
  if (!gate.allowed) {
    return {
      triggered: false,
      skippedReason: gate.reason,
      status: "SKIPPED",
      total: 0,
      synced: 0,
      pending: 0,
      failed: 0,
      lastError: null,
    };
  }

  const isDefaultUnfilteredFlush =
    !options?.allowedEntityTypes && !options?.retryConflicts;

  if (isDefaultUnfilteredFlush && flushInFlightPromise) {
    return flushInFlightPromise;
  }

  const runFlush = withSerializedChain("dispatch", async (): Promise<SyncDispatchSummary> => {
    const now = new Date();
    const staleThreshold = new Date(now.getTime() - 2 * 60_000);
    const entityFilter =
      options?.allowedEntityTypes && options.allowedEntityTypes.length > 0
        ? { entityType: { in: options.allowedEntityTypes } }
        : {};

    // Recover any interrupted SYNCING items older than 2 minutes back to PENDING
    // without overwriting an already-recorded lastError.
    await prisma.contentSyncItem.updateMany({
      where: {
        status: "SYNCING",
        updatedAt: { lte: staleThreshold },
        lastError: { not: null },
        ...entityFilter,
      },
      data: {
        status: "PENDING",
        nextRetryAt: null,
      },
    });
    await prisma.contentSyncItem.updateMany({
      where: {
        status: "SYNCING",
        updatedAt: { lte: staleThreshold },
        lastError: null,
        ...entityFilter,
      },
      data: {
        status: "PENDING",
        nextRetryAt: null,
        lastError: "Recovered stale SYNCING state for retry.",
      },
    });

    const andFilters: Record<string, unknown>[] = [];
    if (!options?.ignoreBackoff) {
      andFilters.push({
        OR: [{ nextRetryAt: null }, { nextRetryAt: { lte: now } }],
      });
    }
    if (!options?.retryConflicts) {
      andFilters.push({
        OR: [{ lastError: null }, { NOT: { lastError: { startsWith: "CONFLICT:" } } }],
      });
    }

    const candidates = await prisma.contentSyncItem.findMany({
      where: {
        status: { in: ["PENDING", "FAILED"] },
        ...entityFilter,
        ...(andFilters.length > 0 ? { AND: andFilters } : {}),
      },
      orderBy: { createdAt: "asc" },
      take: options?.maxItems ?? 30,
    });

    if (candidates.length === 0) {
      return {
        triggered: true,
        status: "SYNCED",
        total: 0,
        synced: 0,
        pending: 0,
        failed: 0,
        lastError: null,
      };
    }

    let synced = 0;
    let failed = 0;
    let lastError: string | null = null;

    for (const item of candidates) {
      const res = await dispatchQueuedItemById(item.id);
      if (res.status === "SYNCED") {
        synced += 1;
      } else if (res.status === "FAILED") {
        failed += 1;
        lastError = res.error;
      }
    }

    const remainingPending = await prisma.contentSyncItem.count({
      where: {
        status: { in: ["PENDING", "FAILED"] },
        ...entityFilter,
      },
    });

    return {
      triggered: true,
      status: failed > 0 ? "FAILED" : remainingPending > 0 ? "PENDING" : "SYNCED",
      total: candidates.length,
      synced,
      pending: remainingPending,
      failed,
      lastError,
    };
  });

  if (isDefaultUnfilteredFlush) {
    flushInFlightPromise = runFlush;
    try {
      return await runFlush;
    } finally {
      if (flushInFlightPromise === runFlush) {
        flushInFlightPromise = null;
      }
    }
  }

  return runFlush;
}

// ---------- Production Side: Authorization, Validation & Idempotent Neon Upsert ----------

function parseStringOptions(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map((x) => String(x ?? "").trim());
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((x) => String(x ?? "").trim());
    } catch {
      return [];
    }
  }
  return [];
}

function validateSafeUrl(value: unknown, httpsOnly = false): boolean {
  if (value === null || value === undefined || value === "") return true;
  if (typeof value !== "string" || value.length > 2048) return false;
  if (!httpsOnly && value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const u = new URL(value);
    return httpsOnly ? u.protocol === "https:" : u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export async function authorizeSyncActorOnDatabase(
  envelope: ContentSyncEnvelope,
  authenticatedSession?: { userId: string; role: UserRole; username: string } | null
): Promise<
  | {
      ok: true;
      effectiveRole: "OWNER" | "MENTOR";
      canEditExamContent: boolean;
      canPublishExams: boolean;
    }
  | { ok: false; status: number; error: string }
> {
  if (envelope.actorRole !== "OWNER" && envelope.actorRole !== "MENTOR") {
    return {
      ok: false,
      status: 403,
      error: "Forbidden: Invalid sync actor role.",
    };
  }

  // Never allow a lower-privileged session to spoof OWNER or another user's identity
  if (authenticatedSession) {
    if (authenticatedSession.role !== "OWNER" && authenticatedSession.role !== "MENTOR") {
      return {
        ok: false,
        status: 403,
        error: "Forbidden: Session role cannot push synced content.",
      };
    }
    if (authenticatedSession.role !== "OWNER") {
      if (envelope.actorRole !== authenticatedSession.role) {
        return {
          ok: false,
          status: 403,
          error: "Forbidden: Actor role cannot exceed authenticated session role.",
        };
      }
      if (
        !envelope.actorUsername.trim() ||
        envelope.actorUsername.trim().toLowerCase() !==
          authenticatedSession.username.trim().toLowerCase()
      ) {
        return {
          ok: false,
          status: 403,
          error: "Forbidden: Actor username must match authenticated Mentor session.",
        };
      }
    }
  }

  if (OWNER_ONLY_MODULES.has(envelope.entityType)) {
    if (envelope.actorRole !== "OWNER") {
      return {
        ok: false,
        status: 403,
        error: `Forbidden: ${envelope.entityType} requires Academy Owner authorization.`,
      };
    }
    return {
      ok: true,
      effectiveRole: "OWNER",
      canEditExamContent: true,
      canPublishExams: true,
    };
  }

  if (envelope.actorRole === "OWNER") {
    return {
      ok: true,
      effectiveRole: "OWNER",
      canEditExamContent: true,
      canPublishExams: true,
    };
  }

  const normalizedActorUsername = envelope.actorUsername.trim();
  if (!normalizedActorUsername) {
    return {
      ok: false,
      status: 403,
      error: "Forbidden: Mentor actor username is required.",
    };
  }

  // Verify active Mentor account & DB permissions (never trust envelope-supplied permissions)
  const mentorAccount = await prisma.userAccount.findFirst({
    where: {
      ...(authenticatedSession ? { id: authenticatedSession.userId } : {}),
      role: "MENTOR",
      isActive: true,
      username: normalizedActorUsername,
    },
    include: { mentorPermission: true },
  });

  if (!mentorAccount) {
    return {
      ok: false,
      status: 403,
      error: "Forbidden: Active Mentor account not found on Production.",
    };
  }

  const perms = mentorAccount.mentorPermission ?? DEFAULT_MENTOR_PERMISSIONS;
  if (envelope.entityType === "QUESTION") {
    if (!perms.canManageQuestions) {
      return {
        ok: false,
        status: 403,
        error: "Forbidden: Mentor does not have Question Bank permission.",
      };
    }
    return {
      ok: true,
      effectiveRole: "MENTOR",
      canEditExamContent: false,
      canPublishExams: perms.canPublishExams,
    };
  }

  if (envelope.entityType === "EXAM") {
    const [security, existingExam] = await Promise.all([
      prisma.securitySetting.findUnique({ where: { id: "default" } }),
      prisma.exam.findUnique({
        where: { id: envelope.entityId },
        select: { id: true, isPublished: true },
      }),
    ]);
    const examObj =
      envelope.data && typeof envelope.data === "object"
        ? (envelope.data.exam as Record<string, unknown> | undefined)
        : undefined;
    const requestsPublishChange =
      existingExam !== null &&
      typeof examObj?.isPublished === "boolean" &&
      examObj.isPublished !== existingExam.isPublished;

    if (!existingExam) {
      if (security && !security.allowMentorExamCreation) {
        return {
          ok: false,
          status: 403,
          error: "Forbidden: Mentor exam creation is disabled in Production Security Settings.",
        };
      }
      if (!perms.canCreateExams) {
        return {
          ok: false,
          status: 403,
          error: "Forbidden: Mentor does not have permission to create examinations.",
        };
      }
    } else {
      const hasEditPermission = perms.canEditExams;
      const hasPublishPermission =
        perms.canPublishExams && !(security?.requireOwnerApprovalToPublish ?? false);
      if (!hasEditPermission && !(requestsPublishChange && hasPublishPermission)) {
        return {
          ok: false,
          status: 403,
          error: "Forbidden: Mentor does not have permission to edit existing examinations.",
        };
      }
    }

    return {
      ok: true,
      effectiveRole: "MENTOR",
      canEditExamContent: existingExam ? perms.canEditExams : perms.canCreateExams,
      canPublishExams:
        perms.canPublishExams && !(security?.requireOwnerApprovalToPublish ?? false),
    };
  }

  return { ok: false, status: 403, error: "Forbidden module access." };
}

function assertProductionFreshness(
  existingUpdatedAt: Date | null | undefined,
  incomingUpdatedAt: Date | null,
  entityLabel: string
): void {
  if (!existingUpdatedAt) return;
  if (!incomingUpdatedAt) {
    throw new SyncConflictError(
      `Source freshness timestamp missing for existing ${entityLabel}. Production record preserved for review.`
    );
  }
  if (existingUpdatedAt.getTime() >= incomingUpdatedAt.getTime()) {
    throw new SyncConflictError(
      `Production ${entityLabel} (${existingUpdatedAt.toISOString()}) is newer than or equal to local source (${incomingUpdatedAt.toISOString()}). Production record preserved for review.`
    );
  }
}

function isPrismaUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === "P2002"
  );
}

export async function applySyncedEnvelopeToDatabase(
  envelope: ContentSyncEnvelope,
  authContext?: {
    effectiveRole: "OWNER" | "MENTOR";
    canEditExamContent: boolean;
    canPublishExams: boolean;
  },
  allowUniqueRetry = true
): Promise<{
  ok: true;
  deduplicated: boolean;
  entityType: SyncEntityType;
  entityId: string;
}> {
  if (
    envelope.sourceUpdatedAt !== undefined &&
    envelope.sourceUpdatedAt !== null &&
    !parseIsoTimestamp(envelope.sourceUpdatedAt)
  ) {
    throw new SyncConflictError("Invalid sourceUpdatedAt timestamp in sync envelope.");
  }
  const incomingUpdatedAt = parseIsoTimestamp(envelope.sourceUpdatedAt);

  let notifyExam: {
    id: string;
    titleEn: string;
    titleHi: string;
    questionCount: number;
    durationMinutes: number;
  } | null = null;
  let deduplicated = false;

  try {
    await prisma.$transaction(async (tx) => {
      // Check idempotency ledger inside the same transaction to eliminate read-then-write races
      const existingSync = await tx.contentSyncItem.findUnique({
        where: { idempotencyKey: envelope.idempotencyKey },
      });

      if (existingSync?.status === "SYNCED") {
        const payloadKey =
          typeof envelope.data?.key === "string" ? envelope.data.key : undefined;
        const targetExists = await checkEntityExistsTx(
          tx,
          envelope.entityType,
          envelope.entityId,
          payloadKey
        );
        if (targetExists) {
          deduplicated = true;
          return;
        }
      }

      const d = envelope.data;

      // Re-verify module/actor authorization inside the transaction using DB state only
      if (OWNER_ONLY_MODULES.has(envelope.entityType) && envelope.actorRole !== "OWNER") {
        throw new SyncAuthorizationError(
          `Forbidden: ${envelope.entityType} requires Academy Owner authorization.`
        );
      }

      if (envelope.actorRole !== "OWNER" && envelope.actorRole !== "MENTOR") {
        throw new SyncAuthorizationError("Forbidden: Invalid sync actor role.");
      }

      switch (envelope.entityType) {
        case "QUESTION": {
          if (envelope.actorRole === "MENTOR") {
            const actorUsername = envelope.actorUsername.trim();
            if (!actorUsername) {
              throw new SyncAuthorizationError(
                "Forbidden: Mentor actor username is required."
              );
            }
            const mentorAcc = await tx.userAccount.findFirst({
              where: {
                role: "MENTOR",
                isActive: true,
                username: actorUsername,
              },
              include: { mentorPermission: true },
            });
            if (!mentorAcc) {
              throw new SyncAuthorizationError(
                "Forbidden: Active Mentor account not found on Production."
              );
            }
            const mentorPerms =
              mentorAcc.mentorPermission ?? DEFAULT_MENTOR_PERMISSIONS;
            if (!mentorPerms.canManageQuestions) {
              throw new SyncAuthorizationError(
                "Forbidden: Mentor does not have Question Bank permission."
              );
            }
          }

          const optsEn = parseStringOptions(d.optionsEn);
          const optsHi = parseStringOptions(d.optionsHi);
          if (
            typeof d.subject !== "string" ||
            !d.subject.trim() ||
            typeof d.topic !== "string" ||
            !d.topic.trim() ||
            typeof d.questionEn !== "string" ||
            !d.questionEn.trim() ||
            optsEn.length !== 4 ||
            optsEn.some((o) => !o)
          ) {
            throw new Error("Invalid Question payload.");
          }
          const imgErr = validateExplanationImage(
            typeof d.explanationImage === "string" ? d.explanationImage : null
          );
          if (imgErr) throw new Error(imgErr);

          const existingQuestion = await tx.question.findUnique({
            where: { id: envelope.entityId },
            select: { id: true, updatedAt: true },
          });
          assertProductionFreshness(
            existingQuestion?.updatedAt,
            incomingUpdatedAt,
            "Question"
          );

          const qData = {
            subject: d.subject.trim(),
            topic: d.topic.trim(),
            difficulty: typeof d.difficulty === "string" ? d.difficulty : "LEVEL_1",
            examTrack: typeof d.examTrack === "string" ? d.examTrack : "FOUNDATION_6_9",
            questionEn: d.questionEn.trim(),
            questionHi:
              typeof d.questionHi === "string" && d.questionHi.trim()
                ? d.questionHi.trim()
                : d.questionEn.trim(),
            optionsEn: JSON.stringify(optsEn),
            optionsHi: JSON.stringify(
              optsHi.length === 4 ? optsHi.map((o, i) => o || optsEn[i]) : optsEn
            ),
            correctOption: Math.min(3, Math.max(0, Number(d.correctOption ?? 0))),
            explanationEn: typeof d.explanationEn === "string" ? d.explanationEn.trim() : "",
            explanationHi:
              typeof d.explanationHi === "string" && d.explanationHi.trim()
                ? d.explanationHi.trim()
                : typeof d.explanationEn === "string"
                  ? d.explanationEn.trim()
                  : "",
            explanationImage:
              typeof d.explanationImage === "string" && d.explanationImage.trim()
                ? d.explanationImage.trim()
                : null,
            isActive: typeof d.isActive === "boolean" ? d.isActive : true,
          };

          if (existingQuestion) {
            await tx.question.update({
              where: { id: existingQuestion.id },
              data: qData,
            });
          } else {
            await tx.question.create({
              data: { id: envelope.entityId, ...qData },
            });
          }
          break;
        }

        case "EXAM": {
          const examObj = d.exam as Record<string, unknown> | undefined;
          const examQuestions = Array.isArray(d.questions)
            ? (d.questions as Array<{
                id?: string;
                sectionName?: string;
                orderIndex?: number;
                question?: Record<string, unknown>;
              }>)
            : [];

          if (!examObj || typeof examObj.titleEn !== "string" || !examObj.titleEn.trim()) {
            throw new Error("Invalid Exam payload: titleEn required.");
          }
          if (examQuestions.length === 0) {
            throw new Error("Invalid Exam payload: at least 1 question required.");
          }

          const existingExam = await tx.exam.findUnique({
            where: { id: envelope.entityId },
            select: { id: true, updatedAt: true, isPublished: true },
          });
          assertProductionFreshness(
            existingExam?.updatedAt,
            incomingUpdatedAt,
            "Examination"
          );

          const parsedQuestionsForValidation = examQuestions.map((item) => {
            const q = item.question || {};
            const optsEn = parseStringOptions(q.optionsEn);
            const optsHi = parseStringOptions(q.optionsHi);
            return {
              subject: String(q.subject || ""),
              topic: String(q.topic || ""),
              questionEn: String(q.questionEn || ""),
              questionHi: String(q.questionHi || q.questionEn || ""),
              optionsEn: optsEn,
              optionsHi: optsHi.length === 4 ? optsHi : optsEn,
              correctOption: Number(q.correctOption ?? 0),
              explanationImage:
                typeof q.explanationImage === "string" ? q.explanationImage : null,
            };
          });

          const validation = validateExamPackage({
            titleEn: String(examObj.titleEn),
            titleHi: String(examObj.titleHi || examObj.titleEn),
            type: String(examObj.type || "DAILY"),
            examTrack: String(examObj.examTrack || "FOUNDATION_6_9"),
            difficulty: String(examObj.difficulty || "PROGRESSIVE"),
            durationMinutes: Number(examObj.durationMinutes || 20),
            marksPerCorrect: Number(examObj.marksPerCorrect ?? 1),
            negativeMarks: Number(examObj.negativeMarks ?? 0),
            questions: parsedQuestionsForValidation,
          });
          if (!validation.valid) {
            throw new Error(validation.errors.join(" "));
          }

          // Recheck active Mentor account, SecuritySetting & DB permissions inside transaction
          let mentorCanCreateExams = true;
          let mentorCanEditExams = true;
          let mentorCanManageQuestions = true;
          let mentorCanPublish = envelope.actorRole === "OWNER";

          if (envelope.actorRole === "MENTOR") {
            const actorUsername = envelope.actorUsername.trim();
            if (!actorUsername) {
              throw new SyncAuthorizationError(
                "Forbidden: Mentor actor username is required."
              );
            }
            const [security, mentorAcc] = await Promise.all([
              tx.securitySetting.findUnique({ where: { id: "default" } }),
              tx.userAccount.findFirst({
                where: {
                  role: "MENTOR",
                  isActive: true,
                  username: actorUsername,
                },
                include: { mentorPermission: true },
              }),
            ]);
            if (!mentorAcc) {
              throw new SyncAuthorizationError(
                "Forbidden: Active Mentor account not found on Production."
              );
            }
            const effectivePerms =
              mentorAcc.mentorPermission ?? DEFAULT_MENTOR_PERMISSIONS;
            mentorCanCreateExams =
              effectivePerms.canCreateExams &&
              !(security && !security.allowMentorExamCreation);
            mentorCanEditExams = effectivePerms.canEditExams;
            mentorCanManageQuestions = effectivePerms.canManageQuestions;
            mentorCanPublish =
              effectivePerms.canPublishExams &&
              !(security?.requireOwnerApprovalToPublish ?? false) &&
              (authContext ? authContext.canPublishExams : true);
          }

          const allowEditExamContent =
            envelope.actorRole === "OWNER"
              ? true
              : (existingExam ? mentorCanEditExams : mentorCanCreateExams) &&
                (authContext ? authContext.canEditExamContent : true);

          if (!existingExam && !allowEditExamContent) {
            throw new SyncAuthorizationError(
              "Forbidden: Mentor does not have permission to create examinations or questions."
            );
          }

          let targetIsPublished = Boolean(examObj.isPublished);
          if (envelope.actorRole === "MENTOR" && !mentorCanPublish) {
            targetIsPublished = existingExam ? existingExam.isPublished : false;
          }

          const examFields = {
            titleEn: String(examObj.titleEn).trim(),
            titleHi: String(examObj.titleHi || examObj.titleEn).trim(),
            descriptionEn: String(examObj.descriptionEn || "").trim(),
            descriptionHi: String(examObj.descriptionHi || examObj.descriptionEn || "").trim(),
            type: String(examObj.type || "DAILY"),
            subjectFilter:
              typeof examObj.subjectFilter === "string" && examObj.subjectFilter
                ? examObj.subjectFilter
                : null,
            examTrack: String(examObj.examTrack || "FOUNDATION_6_9"),
            difficulty: String(examObj.difficulty || "PROGRESSIVE"),
            durationMinutes: Math.max(5, Number(examObj.durationMinutes || 20)),
            marksPerCorrect: Math.max(0.25, Number(examObj.marksPerCorrect ?? 1)),
            negativeMarks: Math.max(0, Number(examObj.negativeMarks ?? 0)),
            scheduledDate:
              typeof examObj.scheduledDate === "string" && examObj.scheduledDate
                ? examObj.scheduledDate
                : null,
            isPublished: targetIsPublished,
          };

          if (existingExam && !allowEditExamContent) {
            if (envelope.actorRole === "MENTOR" && !mentorCanPublish) {
              throw new SyncAuthorizationError(
                "Forbidden: Mentor does not have permission to edit or publish existing examinations."
              );
            }
            // Publish-only workflow: toggle ONLY isPublished; never touch Questions or ExamQuestion rows
            await tx.exam.update({
              where: { id: existingExam.id },
              data: { isPublished: targetIsPublished },
            });

            if (targetIsPublished && !existingExam.isPublished) {
              notifyExam = {
                id: envelope.entityId,
                titleEn: examFields.titleEn,
                titleHi: examFields.titleHi,
                questionCount: examQuestions.length,
                durationMinutes: examFields.durationMinutes,
              };
            }
            break;
          }

          // Resolve/create/update referenced Question records strictly according to DB permissions
          const linkedQuestionIds: Array<{
            questionId: string;
            sectionName: string;
            orderIndex: number;
          }> = [];

          for (let idx = 0; idx < examQuestions.length; idx++) {
            const entry = examQuestions[idx];
            const q = entry.question;
            if (!q || typeof q.id !== "string" || !q.id) {
              throw new Error(`Exam question #${idx + 1} missing question id.`);
            }
            const optsEn = parseStringOptions(q.optionsEn);
            const optsHi = parseStringOptions(q.optionsHi);
            if (optsEn.length !== 4 || optsEn.some((opt) => !opt.trim())) {
              throw new Error(
                `Exam question #${idx + 1} must include 4 non-empty English options.`
              );
            }
            const normalizedOptsHi = Array.from({ length: 4 }, (_, optIdx) => {
              const hiVal = String(optsHi[optIdx] ?? "").trim();
              return hiVal || optsEn[optIdx];
            });
            const qPayload = {
              subject: String(q.subject || ""),
              topic: String(q.topic || "").trim(),
              difficulty: String(q.difficulty || "LEVEL_1"),
              examTrack: String(q.examTrack || "FOUNDATION_6_9"),
              questionEn: String(q.questionEn || "").trim(),
              questionHi: String(q.questionHi || q.questionEn || "").trim(),
              optionsEn: JSON.stringify(optsEn),
              optionsHi: JSON.stringify(normalizedOptsHi),
              correctOption: Math.min(3, Math.max(0, Number(q.correctOption ?? 0))),
              explanationEn: String(q.explanationEn || "").trim(),
              explanationHi: String(q.explanationHi || q.explanationEn || "").trim(),
              explanationImage:
                typeof q.explanationImage === "string" && q.explanationImage.trim()
                  ? q.explanationImage.trim()
                  : null,
              isActive: typeof q.isActive === "boolean" ? q.isActive : true,
            };

            const existingQuestion = await tx.question.findUnique({
              where: { id: q.id },
              select: { id: true, updatedAt: true },
            });

            if (!existingQuestion) {
              if (!allowEditExamContent || (envelope.actorRole === "MENTOR" && !mentorCanManageQuestions)) {
                throw new SyncAuthorizationError(
                  `Forbidden: Question Bank permission is required to create new Question "${q.id}" via Exam sync.`
                );
              }
              await tx.question.create({ data: { id: q.id, ...qPayload } });
            } else if (
              allowEditExamContent &&
              (envelope.actorRole === "OWNER" || mentorCanManageQuestions)
            ) {
              const bundledUpdatedAt = parseIsoTimestamp(q.updatedAt);
              // Only update an existing Production question if the bundled snapshot is strictly newer
              if (
                bundledUpdatedAt &&
                bundledUpdatedAt.getTime() > existingQuestion.updatedAt.getTime()
              ) {
                await tx.question.update({
                  where: { id: q.id },
                  data: qPayload,
                });
              }
            }

            linkedQuestionIds.push({
              questionId: q.id,
              sectionName: String(entry.sectionName || q.subject || "General"),
              orderIndex:
                typeof entry.orderIndex === "number" ? entry.orderIndex : idx,
            });
          }

          if (existingExam) {
            // Update exam in place to preserve any existing student TestAttempt rows
            await tx.examQuestion.deleteMany({ where: { examId: existingExam.id } });
            await tx.exam.update({
              where: { id: existingExam.id },
              data: {
                ...examFields,
                questions: {
                  create: linkedQuestionIds,
                },
              },
            });
          } else {
            await tx.exam.create({
              data: {
                id: envelope.entityId,
                ...examFields,
                questions: {
                  create: linkedQuestionIds,
                },
              },
            });
          }

          if (targetIsPublished && !existingExam?.isPublished) {
            notifyExam = {
              id: envelope.entityId,
              titleEn: examFields.titleEn,
              titleHi: examFields.titleHi,
              questionCount: linkedQuestionIds.length,
              durationMinutes: examFields.durationMinutes,
            };
          }
          break;
        }

        case "MOTTO": {
          if (
            typeof d.titleEn !== "string" ||
            !d.titleEn.trim() ||
            typeof d.titleHi !== "string" ||
            !d.titleHi.trim() ||
            typeof d.contentEn !== "string" ||
            !d.contentEn.trim() ||
            typeof d.contentHi !== "string" ||
            !d.contentHi.trim()
          ) {
            throw new Error("Invalid Motto & Facts payload.");
          }
          const keyVal = typeof d.key === "string" && d.key ? d.key : `overview-${envelope.entityId}`;
          const data = {
            key: keyVal,
            titleEn: d.titleEn.trim(),
            titleHi: d.titleHi.trim(),
            contentEn: d.contentEn.trim(),
            contentHi: d.contentHi.trim(),
            sanskritText: typeof d.sanskritText === "string" ? d.sanskritText.trim() : "",
            sortOrder: Number.isInteger(d.sortOrder) ? Number(d.sortOrder) : 0,
            isActive: typeof d.isActive === "boolean" ? d.isActive : true,
          };
          const existingById = await tx.iafOverviewItem.findUnique({
            where: { id: envelope.entityId },
            select: { id: true, updatedAt: true },
          });
          const existingByKey = existingById
            ? existingById
            : await tx.iafOverviewItem.findUnique({
                where: { key: keyVal },
                select: { id: true, updatedAt: true },
              });
          assertProductionFreshness(
            existingByKey?.updatedAt,
            incomingUpdatedAt,
            "Motto & Facts item"
          );
          if (existingByKey) {
            await tx.iafOverviewItem.update({
              where: { id: existingByKey.id },
              data,
            });
          } else {
            await tx.iafOverviewItem.create({
              data: { id: envelope.entityId, ...data },
            });
          }
          break;
        }

        case "COMMAND": {
          if (
            typeof d.nameEn !== "string" ||
            !d.nameEn.trim() ||
            typeof d.nameHi !== "string" ||
            !d.nameHi.trim() ||
            typeof d.hqEn !== "string" ||
            !d.hqEn.trim()
          ) {
            throw new Error("Invalid IAF Command payload.");
          }
          const keyVal = typeof d.key === "string" && d.key ? d.key : `command-${envelope.entityId}`;
          const data = {
            key: keyVal,
            nameEn: d.nameEn.trim(),
            nameHi: d.nameHi.trim(),
            hqEn: d.hqEn.trim(),
            hqHi: typeof d.hqHi === "string" ? d.hqHi.trim() : d.hqEn.trim(),
            typeEn: typeof d.typeEn === "string" ? d.typeEn.trim() : "Operational Command",
            typeHi: typeof d.typeHi === "string" ? d.typeHi.trim() : "ऑपरेशनल कमान",
            sortOrder: Number.isInteger(d.sortOrder) ? Number(d.sortOrder) : 0,
            isActive: typeof d.isActive === "boolean" ? d.isActive : true,
          };
          const existingById = await tx.iafCommand.findUnique({
            where: { id: envelope.entityId },
            select: { id: true, updatedAt: true },
          });
          const existingByKey = existingById
            ? existingById
            : await tx.iafCommand.findUnique({
                where: { key: keyVal },
                select: { id: true, updatedAt: true },
              });
          assertProductionFreshness(
            existingByKey?.updatedAt,
            incomingUpdatedAt,
            "IAF Command"
          );
          if (existingByKey) {
            await tx.iafCommand.update({
              where: { id: existingByKey.id },
              data,
            });
          } else {
            await tx.iafCommand.create({
              data: { id: envelope.entityId, ...data },
            });
          }
          break;
        }

        case "AIRCRAFT": {
          if (
            typeof d.category !== "string" ||
            typeof d.nameEn !== "string" ||
            !d.nameEn.trim() ||
            typeof d.nameHi !== "string" ||
            !d.nameHi.trim() ||
            typeof d.roleEn !== "string" ||
            !d.roleEn.trim() ||
            typeof d.roleHi !== "string" ||
            !d.roleHi.trim()
          ) {
            throw new Error("Invalid Aircraft & Missiles payload.");
          }
          if (!validateSafeUrl(d.imageUrl, true)) {
            throw new Error("Aircraft primary imageUrl must be a valid HTTPS URL.");
          }

          const existingAircraft = await tx.iafKnowledgeItem.findUnique({
            where: { id: envelope.entityId },
            select: { id: true, updatedAt: true },
          });
          assertProductionFreshness(
            existingAircraft?.updatedAt,
            incomingUpdatedAt,
            "Aircraft & Missiles item"
          );

          const itemData: Record<string, unknown> = {
            imageUrl: typeof d.imageUrl === "string" && d.imageUrl.trim() ? d.imageUrl.trim() : null,
          };
          for (const f of AIRCRAFT_STRING_FIELDS) {
            itemData[f] = typeof d[f] === "string" ? (d[f] as string).trim() : "";
          }

          const photos = Array.isArray(d.photos)
            ? (d.photos as Array<{ id?: string; imageUrl?: string; sortOrder?: number }>)
            : [];
          for (const p of photos) {
            if (typeof p.imageUrl !== "string" || !validateSafeUrl(p.imageUrl, true)) {
              throw new Error("Every aircraft photo URL must be a valid HTTPS URL.");
            }
          }

          if (existingAircraft) {
            await tx.iafKnowledgeItem.update({
              where: { id: existingAircraft.id },
              data: itemData as never,
            });
          } else {
            await tx.iafKnowledgeItem.create({
              data: { id: envelope.entityId, ...itemData } as never,
            });
          }

          const photoIds = photos
            .map((p) => p.id)
            .filter((id): id is string => typeof id === "string" && id.length > 0);
          await tx.iafKnowledgeImage.deleteMany({
            where: {
              itemId: envelope.entityId,
              ...(photoIds.length > 0 ? { id: { notIn: photoIds } } : {}),
            },
          });
          for (let idx = 0; idx < photos.length; idx++) {
            const p = photos[idx];
            const photoUrl = (p.imageUrl as string).trim();
            const sortOrder = typeof p.sortOrder === "number" ? p.sortOrder : idx;
            if (p.id) {
              await tx.iafKnowledgeImage.upsert({
                where: { id: p.id },
                update: { imageUrl: photoUrl, sortOrder },
                create: {
                  id: p.id,
                  itemId: envelope.entityId,
                  imageUrl: photoUrl,
                  sortOrder,
                },
              });
            } else {
              await tx.iafKnowledgeImage.create({
                data: {
                  itemId: envelope.entityId,
                  imageUrl: photoUrl,
                  sortOrder,
                },
              });
            }
          }
          break;
        }

        case "RANK": {
          if (
            typeof d.rankEn !== "string" ||
            !d.rankEn.trim() ||
            typeof d.rankHi !== "string" ||
            !d.rankHi.trim() ||
            (d.category !== "Officer" && d.category !== "Airman") ||
            typeof d.equivalentEn !== "string" ||
            !d.equivalentEn.trim()
          ) {
            throw new Error("Invalid IAF Rank payload.");
          }
          const keyVal = typeof d.key === "string" && d.key ? d.key : `rank-${envelope.entityId}`;
          const data = {
            key: keyVal,
            rankEn: d.rankEn.trim(),
            rankHi: d.rankHi.trim(),
            category: d.category,
            equivalentEn: d.equivalentEn.trim(),
            sortOrder: Number.isInteger(d.sortOrder) ? Number(d.sortOrder) : 0,
            isActive: typeof d.isActive === "boolean" ? d.isActive : true,
          };
          const existingById = await tx.iafRank.findUnique({
            where: { id: envelope.entityId },
            select: { id: true, updatedAt: true },
          });
          const existingByKey = existingById
            ? existingById
            : await tx.iafRank.findUnique({
                where: { key: keyVal },
                select: { id: true, updatedAt: true },
              });
          assertProductionFreshness(
            existingByKey?.updatedAt,
            incomingUpdatedAt,
            "IAF Rank"
          );
          if (existingByKey) {
            await tx.iafRank.update({
              where: { id: existingByKey.id },
              data,
            });
          } else {
            await tx.iafRank.create({
              data: { id: envelope.entityId, ...data },
            });
          }
          break;
        }

        case "OPERATION": {
          if (
            typeof d.year !== "string" ||
            !d.year.trim() ||
            typeof d.titleEn !== "string" ||
            !d.titleEn.trim() ||
            typeof d.titleHi !== "string" ||
            !d.titleHi.trim() ||
            typeof d.descEn !== "string" ||
            !d.descEn.trim() ||
            typeof d.descHi !== "string" ||
            !d.descHi.trim()
          ) {
            throw new Error("Invalid Military Operation payload.");
          }
          if (!validateSafeUrl(d.coverImageUrl, false)) {
            throw new Error("Invalid operation cover image URL.");
          }
          const keyVal =
            typeof d.key === "string" && d.key ? d.key : `operation-${envelope.entityId}`;
          const statusVal = d.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
          const data = {
            key: keyVal,
            category: typeof d.category === "string" ? d.category : "AIR_FORCE",
            year: d.year.trim(),
            titleEn: d.titleEn.trim(),
            titleHi: d.titleHi.trim(),
            descEn: d.descEn.trim(),
            descHi: d.descHi.trim(),
            operationCategory:
              typeof d.operationCategory === "string" && d.operationCategory.trim()
                ? d.operationCategory.trim()
                : "GENERAL",
            backgroundEn: typeof d.backgroundEn === "string" ? d.backgroundEn : "",
            backgroundHi: typeof d.backgroundHi === "string" ? d.backgroundHi : "",
            objectiveEn: typeof d.objectiveEn === "string" ? d.objectiveEn : "",
            objectiveHi: typeof d.objectiveHi === "string" ? d.objectiveHi : "",
            roleEn: typeof d.roleEn === "string" ? d.roleEn : "",
            roleHi: typeof d.roleHi === "string" ? d.roleHi : "",
            significanceEn: typeof d.significanceEn === "string" ? d.significanceEn : "",
            significanceHi: typeof d.significanceHi === "string" ? d.significanceHi : "",
            factsJson: typeof d.factsJson === "string" ? d.factsJson : "[]",
            datesJson: typeof d.datesJson === "string" ? d.datesJson : "[]",
            heroesJson: typeof d.heroesJson === "string" ? d.heroesJson : "[]",
            relatedOperationsJson:
              typeof d.relatedOperationsJson === "string" ? d.relatedOperationsJson : "[]",
            coverImageUrl:
              typeof d.coverImageUrl === "string" && d.coverImageUrl.trim()
                ? d.coverImageUrl.trim()
                : null,
            galleryJson: typeof d.galleryJson === "string" ? d.galleryJson : "[]",
            sourcesJson: typeof d.sourcesJson === "string" ? d.sourcesJson : "[]",
            status: statusVal,
            isFeatured: typeof d.isFeatured === "boolean" ? d.isFeatured : false,
            sortOrder: Number.isInteger(d.sortOrder) ? Number(d.sortOrder) : 0,
            isActive: typeof d.isActive === "boolean" ? d.isActive : true,
          };
          const existingById = await tx.iafOperation.findUnique({
            where: { id: envelope.entityId },
            select: { id: true, updatedAt: true },
          });
          const existingByKey = existingById
            ? existingById
            : await tx.iafOperation.findUnique({
                where: { key: keyVal },
                select: { id: true, updatedAt: true },
              });
          assertProductionFreshness(
            existingByKey?.updatedAt,
            incomingUpdatedAt,
            "Military Operation"
          );
          if (existingByKey) {
            await tx.iafOperation.update({
              where: { id: existingByKey.id },
              data,
            });
          } else {
            await tx.iafOperation.create({
              data: { id: envelope.entityId, ...data },
            });
          }
          break;
        }

        case "ROADMAP": {
          if (
            typeof d.stageEn !== "string" ||
            !d.stageEn.trim() ||
            typeof d.stageHi !== "string" ||
            !d.stageHi.trim() ||
            typeof d.descEn !== "string" ||
            !d.descEn.trim() ||
            typeof d.descHi !== "string" ||
            !d.descHi.trim()
          ) {
            throw new Error("Invalid Career Roadmap payload.");
          }
          if (!validateSafeUrl(d.imageUrl, false)) {
            throw new Error("Invalid roadmap image URL.");
          }
          const keyVal =
            typeof d.key === "string" && d.key ? d.key : `roadmap-${envelope.entityId}`;
          const data = {
            key: keyVal,
            stageEn: d.stageEn.trim(),
            stageHi: d.stageHi.trim(),
            descEn: d.descEn.trim(),
            descHi: d.descHi.trim(),
            eligibility: typeof d.eligibility === "string" ? d.eligibility.trim() : "",
            ageCriteria: typeof d.ageCriteria === "string" ? d.ageCriteria.trim() : "",
            educationQualification:
              typeof d.educationQualification === "string"
                ? d.educationQualification.trim()
                : "",
            selectionProcess:
              typeof d.selectionProcess === "string" ? d.selectionProcess.trim() : "",
            preparationGuidance:
              typeof d.preparationGuidance === "string" ? d.preparationGuidance.trim() : "",
            imageUrl:
              typeof d.imageUrl === "string" && d.imageUrl.trim() ? d.imageUrl.trim() : null,
            sortOrder: Number.isInteger(d.sortOrder) ? Number(d.sortOrder) : 0,
            isActive: typeof d.isActive === "boolean" ? d.isActive : true,
          };
          const existingById = await tx.iafRoadmapItem.findUnique({
            where: { id: envelope.entityId },
            select: { id: true, updatedAt: true },
          });
          const existingByKey = existingById
            ? existingById
            : await tx.iafRoadmapItem.findUnique({
                where: { key: keyVal },
                select: { id: true, updatedAt: true },
              });
          assertProductionFreshness(
            existingByKey?.updatedAt,
            incomingUpdatedAt,
            "Career Roadmap item"
          );
          if (existingByKey) {
            await tx.iafRoadmapItem.update({
              where: { id: existingByKey.id },
              data,
            });
          } else {
            await tx.iafRoadmapItem.create({
              data: { id: envelope.entityId, ...data },
            });
          }
          break;
        }

        case "SETTINGS": {
          const existingSetting = await tx.siteSetting.findUnique({
            where: { id: "default" },
            select: { id: true, updatedAt: true },
          });
          assertProductionFreshness(
            existingSetting?.updatedAt,
            incomingUpdatedAt,
            "Cadet Settings"
          );

          const cadetName =
            typeof d.cadetName === "string" && d.cadetName.trim()
              ? d.cadetName.trim()
              : undefined;
          const targetGoal =
            typeof d.targetGoal === "string" && d.targetGoal.trim()
              ? d.targetGoal.trim()
              : undefined;
          const defaultLanguage =
            d.defaultLanguage === "en" || d.defaultLanguage === "hi"
              ? d.defaultLanguage
              : undefined;
          const welcomeMessageEn =
            typeof d.welcomeMessageEn === "string"
              ? d.welcomeMessageEn.trim()
              : undefined;
          const welcomeMessageHi =
            typeof d.welcomeMessageHi === "string"
              ? d.welcomeMessageHi.trim()
              : undefined;

          if (existingSetting) {
            await tx.siteSetting.update({
              where: { id: "default" },
              data: {
                ...(cadetName ? { cadetName } : {}),
                ...(targetGoal ? { targetGoal } : {}),
                ...(defaultLanguage ? { defaultLanguage } : {}),
                ...(welcomeMessageEn !== undefined ? { welcomeMessageEn } : {}),
                ...(welcomeMessageHi !== undefined ? { welcomeMessageHi } : {}),
              },
            });
          } else {
            await tx.siteSetting.create({
              data: {
                id: "default",
                academyName: "IAF – Indian Air Force Academy",
                cadetName: cadetName || "Cadet",
                targetGoal: targetGoal || "Foundation (Class 6–12) → Indian Air Force",
                defaultLanguage: defaultLanguage || "en",
                ...(welcomeMessageEn ? { welcomeMessageEn } : {}),
                ...(welcomeMessageHi ? { welcomeMessageHi } : {}),
              },
            });
          }

          if (cadetName) {
            await tx.userAccount.updateMany({
              where: { id: "cadet-primary" },
              data: { displayName: cadetName },
            });
          }
          break;
        }
      }

      if (existingSync) {
        await tx.contentSyncItem.update({
          where: { id: existingSync.id },
          data: {
            status: "SYNCED",
            syncedAt: new Date(),
            lastError: null,
            title: envelope.title,
            payloadJson: JSON.stringify(envelope),
          },
        });
      } else {
        await tx.contentSyncItem.create({
          data: {
            idempotencyKey: envelope.idempotencyKey,
            entityType: envelope.entityType,
            entityId: envelope.entityId,
            action: envelope.action,
            actorUsername: envelope.actorUsername,
            actorRole: envelope.actorRole,
            title: envelope.title,
            checksum: envelope.checksum,
            payloadJson: JSON.stringify(envelope),
            status: "SYNCED",
            syncedAt: new Date(),
          },
        });
      }
    });
  } catch (err: unknown) {
    if (isPrismaUniqueConstraintError(err)) {
      const raced = await prisma.contentSyncItem.findUnique({
        where: { idempotencyKey: envelope.idempotencyKey },
        select: { status: true },
      });
      if (raced?.status === "SYNCED") {
        return {
          ok: true,
          deduplicated: true,
          entityType: envelope.entityType,
          entityId: envelope.entityId,
        };
      }
      if (allowUniqueRetry) {
        return applySyncedEnvelopeToDatabase(envelope, authContext, false);
      }
    }
    throw err;
  }

  if (deduplicated) {
    return {
      ok: true,
      deduplicated: true,
      entityType: envelope.entityType,
      entityId: envelope.entityId,
    };
  }

  // Bump catalog version so PWAs refresh; revalidate Next.js App Router pages
  await bumpCatalogVersion();

  try {
    revalidatePath("/admin");
    revalidatePath("/dashboard");
    revalidatePath("/tests");
    revalidatePath("/iaf-hub");
    revalidatePath("/mentor");
    revalidatePath("/owner");
  } catch {
    // Non-fatal outside request render lifecycle
  }

  if (notifyExam) {
    await sendExamPublishedNotifications(notifyExam).catch(() => {});
  }

  return {
    ok: true,
    deduplicated: false,
    entityType: envelope.entityType,
    entityId: envelope.entityId,
  };
}

type SyncTxClient = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

async function checkEntityExistsTx(
  db: SyncTxClient,
  entityType: SyncEntityType,
  entityId: string,
  payloadKey?: string
): Promise<boolean> {
  const keyedWhere = payloadKey
    ? { OR: [{ id: entityId }, { key: payloadKey }] }
    : { id: entityId };
  switch (entityType) {
    case "QUESTION":
      return Boolean(await db.question.findUnique({ where: { id: entityId }, select: { id: true } }));
    case "EXAM":
      return Boolean(await db.exam.findUnique({ where: { id: entityId }, select: { id: true } }));
    case "MOTTO":
      return Boolean(await db.iafOverviewItem.findFirst({ where: keyedWhere, select: { id: true } }));
    case "COMMAND":
      return Boolean(await db.iafCommand.findFirst({ where: keyedWhere, select: { id: true } }));
    case "AIRCRAFT":
      return Boolean(await db.iafKnowledgeItem.findUnique({ where: { id: entityId }, select: { id: true } }));
    case "RANK":
      return Boolean(await db.iafRank.findFirst({ where: keyedWhere, select: { id: true } }));
    case "OPERATION":
      return Boolean(await db.iafOperation.findFirst({ where: keyedWhere, select: { id: true } }));
    case "ROADMAP":
      return Boolean(await db.iafRoadmapItem.findFirst({ where: keyedWhere, select: { id: true } }));
    case "SETTINGS":
      return Boolean(await db.siteSetting.findUnique({ where: { id: "default" }, select: { id: true } }));
  }
}

export async function triggerAutoSync(params: {
  entityType: SyncEntityType;
  entityIds: string[];
  actor: SyncActor;
  request?: Request;
}): Promise<SyncDispatchSummary> {
  const gate = shouldAutoSyncFromCurrentRuntime(params.request);
  if (!gate.allowed) {
    return {
      triggered: false,
      skippedReason: gate.reason,
      status: "SKIPPED",
      total: params.entityIds.length,
      synced: 0,
      pending: 0,
      failed: 0,
      lastError: null,
    };
  }

  try {
    const envelopes: Array<ContentSyncEnvelope | null> = [];
    for (const id of params.entityIds) {
      switch (params.entityType) {
        case "QUESTION":
          envelopes.push(await buildQuestionEnvelope(id, params.actor));
          break;
        case "EXAM":
          envelopes.push(await buildExamEnvelope(id, params.actor));
          break;
        case "MOTTO":
          envelopes.push(await buildMottoEnvelope(id, params.actor));
          break;
        case "COMMAND":
          envelopes.push(await buildCommandEnvelope(id, params.actor));
          break;
        case "AIRCRAFT":
          envelopes.push(await buildAircraftEnvelope(id, params.actor));
          break;
        case "RANK":
          envelopes.push(await buildRankEnvelope(id, params.actor));
          break;
        case "OPERATION":
          envelopes.push(await buildOperationEnvelope(id, params.actor));
          break;
        case "ROADMAP":
          envelopes.push(await buildRoadmapEnvelope(id, params.actor));
          break;
        case "SETTINGS":
          envelopes.push(await buildSettingsEnvelope(params.actor));
          break;
      }
    }
    return await enqueueAndSyncEnvelopes(envelopes, params.request);
  } catch (err: unknown) {
    return {
      triggered: true,
      status: "FAILED",
      total: params.entityIds.length,
      synced: 0,
      pending: params.entityIds.length,
      failed: params.entityIds.length,
      lastError: err instanceof Error ? err.message : "Auto sync failed.",
    };
  }
}
