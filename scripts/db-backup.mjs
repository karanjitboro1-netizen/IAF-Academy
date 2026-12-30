
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const outDir = path.join(process.cwd(), "backups");
  fs.mkdirSync(outDir, { recursive: true });

  const [
    siteSettings,
    securitySettings,
    userAccounts,
    mentorPermissions,
    questions,
    exams,
    examQuestions,
    testAttempts,
    attemptPauseEvents,
    attemptAnswers,
    pushSubscriptions,
    examPublicationRequests,
    iafKnowledgeItems,
    iafKnowledgeImages,
    iafOverviewItems,
    iafCommands,
    iafRanks,
    iafOperations,
    iafRoadmapItems,
    contentSyncItems,
  ] = await Promise.all([
    prisma.siteSetting.findMany(),
    prisma.securitySetting.findMany(),
    prisma.userAccount.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.mentorPermission.findMany(),
    prisma.question.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.exam.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.examQuestion.findMany({ orderBy: { orderIndex: "asc" } }),
    prisma.testAttempt.findMany({ orderBy: { startedAt: "asc" } }),
    prisma.attemptPauseEvent.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.attemptAnswer.findMany(),
    prisma.pushSubscription.findMany(),
    prisma.examPublicationRequest.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.iafKnowledgeItem.findMany({ orderBy: [{ category: "asc" }, { nameEn: "asc" }] }),
    prisma.iafKnowledgeImage.findMany({ orderBy: [{ itemId: "asc" }, { sortOrder: "asc" }] }),
    prisma.iafOverviewItem.findMany({ orderBy: [{ sortOrder: "asc" }, { key: "asc" }] }),
    prisma.iafCommand.findMany({ orderBy: [{ sortOrder: "asc" }, { key: "asc" }] }),
    prisma.iafRank.findMany({ orderBy: [{ sortOrder: "asc" }, { key: "asc" }] }),
    prisma.iafOperation.findMany({ orderBy: [{ sortOrder: "asc" }, { key: "asc" }] }),
    prisma.iafRoadmapItem.findMany({ orderBy: [{ sortOrder: "asc" }, { key: "asc" }] }),
    prisma.contentSyncItem.findMany({ orderBy: { createdAt: "asc" } }),
  ]);

  const stamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-")
    .slice(0, 19);

  const customOut = process.argv[2];

  const filePath = customOut
    ? path.resolve(customOut)
    : path.join(outDir, `iaf-backup-${stamp}.json`);

  const payload = {
    version: 2,
    createdAt: new Date().toISOString(),

    counts: {
      siteSettings: siteSettings.length,
      securitySettings: securitySettings.length,
      userAccounts: userAccounts.length,
      mentorPermissions: mentorPermissions.length,
      questions: questions.length,
      exams: exams.length,
      examQuestions: examQuestions.length,
      testAttempts: testAttempts.length,
      attemptPauseEvents: attemptPauseEvents.length,
      attemptAnswers: attemptAnswers.length,
      pushSubscriptions: pushSubscriptions.length,
      examPublicationRequests: examPublicationRequests.length,
      iafKnowledgeItems: iafKnowledgeItems.length,
      iafKnowledgeImages: iafKnowledgeImages.length,
      iafOverviewItems: iafOverviewItems.length,
      iafCommands: iafCommands.length,
      iafRanks: iafRanks.length,
      iafOperations: iafOperations.length,
      iafRoadmapItems: iafRoadmapItems.length,
      contentSyncItems: contentSyncItems.length,
    },

    data: {
      siteSettings,
      securitySettings,
      userAccounts,
      mentorPermissions,
      questions,
      exams,
      examQuestions,
      testAttempts,
      attemptPauseEvents,
      attemptAnswers,
      pushSubscriptions,
      examPublicationRequests,
      iafKnowledgeItems,
      iafKnowledgeImages,
      iafOverviewItems,
      iafCommands,
      iafRanks,
      iafOperations,
      iafRoadmapItems,
      contentSyncItems,
    },
  };

  fs.writeFileSync(
    filePath,
    JSON.stringify(payload, null, 2),
    "utf8"
  );

  console.log("BACKUP_CREATED:", {
    file: path.relative(process.cwd(), filePath),
    counts: payload.counts,
  });
}

main()
  .catch((err) => {
    console.error("Backup failed:", err.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
