import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  getProductionSyncBaseUrl,
  type SyncEntityType,
} from "@/lib/content-sync";
import { isCloudProductionRuntime } from "@/lib/exam-sync";
import { requireAdminOrMentorPermission } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdminOrMentorPermission([
    "canCreateExams",
    "canEditExams",
    "canPublishExams",
    "canManageQuestions",
  ]);
  if (auth.error) return auth.error;

  const isCloudProd = isCloudProductionRuntime(request.headers.get("host"));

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

  const scopeWhere = allowedEntityTypes
    ? { entityType: { in: allowedEntityTypes } }
    : {};

  const [pendingCount, syncingCount, syncedCount, failedCount, lastSynced, recentItems] =
    await Promise.all([
      prisma.contentSyncItem.count({ where: { status: "PENDING", ...scopeWhere } }),
      prisma.contentSyncItem.count({ where: { status: "SYNCING", ...scopeWhere } }),
      prisma.contentSyncItem.count({ where: { status: "SYNCED", ...scopeWhere } }),
      prisma.contentSyncItem.count({ where: { status: "FAILED", ...scopeWhere } }),
      prisma.contentSyncItem.findFirst({
        where: { status: "SYNCED", syncedAt: { not: null }, ...scopeWhere },
        orderBy: { syncedAt: "desc" },
        select: { syncedAt: true, entityType: true, title: true },
      }),
      prisma.contentSyncItem.findMany({
        where: scopeWhere,
        orderBy: { updatedAt: "desc" },
        take: 25,
        select: {
          id: true,
          entityType: true,
          entityId: true,
          action: true,
          actorUsername: true,
          actorRole: true,
          title: true,
          status: true,
          retryCount: true,
          lastError: true,
          syncedAt: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
    ]);

  return NextResponse.json(
    {
      isProductionRuntime: isCloudProd,
      productionUrl: getProductionSyncBaseUrl(),
      summary: {
        pending: pendingCount,
        syncing: syncingCount,
        synced: syncedCount,
        failed: failedCount,
        lastSyncedAt: lastSynced?.syncedAt ? lastSynced.syncedAt.toISOString() : null,
        lastSyncedTitle: lastSynced?.title ?? null,
        lastSyncedModule: lastSynced?.entityType ?? null,
      },
      items: recentItems.map((item) => ({
        ...item,
        syncedAt: item.syncedAt ? item.syncedAt.toISOString() : null,
        createdAt: item.createdAt.toISOString(),
        updatedAt: item.updatedAt.toISOString(),
      })),
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
