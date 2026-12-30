
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const args = process.argv.slice(2);
  const verifyOnly = args.includes("--verify-only");
  const fileArg = args.find((a) => !a.startsWith("--"));

  if (!fileArg) {
    console.error(
      "Usage: node scripts/db-restore.mjs <backup-file.json> [--verify-only]"
    );
    process.exit(1);
  }

  const filePath = path.resolve(fileArg);

  if (!fs.existsSync(filePath)) {
    console.error("Backup file not found:", filePath);
    process.exit(1);
  }

  const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const data = parsed?.data;

  if (
    !data ||
    !Array.isArray(data.questions) ||
    !Array.isArray(data.exams)
  ) {
    console.error("Invalid backup format.");
    process.exit(1);
  }

  console.log("BACKUP_READ:", parsed.counts);

  if (verifyOnly) {
    console.log("Backup structure verified (dry-run).");
    return;
  }

  let inserted = {
    siteSettings: 0,
    securitySettings: 0,
    userAccounts: 0,
    mentorPermissions: 0,
    questions: 0,
    exams: 0,
    examQuestions: 0,
    testAttempts: 0,
    attemptPauseEvents: 0,
    attemptAnswers: 0,
    pushSubscriptions: 0,
    examPublicationRequests: 0,
    iafKnowledgeItems: 0,
    iafKnowledgeImages: 0,
    iafOverviewItems: 0,
    iafCommands: 0,
    iafRanks: 0,
    iafOperations: 0,
    iafRoadmapItems: 0,
    contentSyncItems: 0,
  };

  for (const s of data.siteSettings || []) {
    const exists = await prisma.siteSetting.findUnique({
      where: { id: s.id },
    });

    if (!exists) {
      await prisma.siteSetting.create({ data: s });
      inserted.siteSettings++;
    }
  }

  for (const sec of data.securitySettings || []) {
    const exists = await prisma.securitySetting.findUnique({
      where: { id: sec.id },
    });
    if (!exists) {
      await prisma.securitySetting.create({ data: sec });
      inserted.securitySettings++;
    }
  }

  for (const ua of data.userAccounts || []) {
    const exists = await prisma.userAccount.findUnique({
      where: { id: ua.id },
    });
    if (!exists) {
      await prisma.userAccount.create({ data: ua });
      inserted.userAccounts++;
    }
  }

  for (const mp of data.mentorPermissions || []) {
    const exists = await prisma.mentorPermission.findUnique({
      where: { id: mp.id },
    });
    if (!exists) {
      await prisma.mentorPermission.create({ data: mp });
      inserted.mentorPermissions++;
    }
  }

  for (const q of data.questions || []) {
    const exists = await prisma.question.findUnique({
      where: { id: q.id },
    });

    if (!exists) {
      await prisma.question.create({ data: q });
      inserted.questions++;
    }
  }

  for (const e of data.exams || []) {
    const exists = await prisma.exam.findUnique({
      where: { id: e.id },
    });

    if (!exists) {
      await prisma.exam.create({ data: e });
      inserted.exams++;
    }
  }

  for (const eq of data.examQuestions || []) {
    const exists = await prisma.examQuestion.findUnique({
      where: { id: eq.id },
    });

    if (!exists) {
      await prisma.examQuestion.create({ data: eq });
      inserted.examQuestions++;
    }
  }

  for (const ta of data.testAttempts || []) {
    const exists = await prisma.testAttempt.findUnique({
      where: { id: ta.id },
    });

    if (!exists) {
      await prisma.testAttempt.create({ data: ta });
      inserted.testAttempts++;
    }
  }

  for (const pe of data.attemptPauseEvents || []) {
    const exists = await prisma.attemptPauseEvent.findUnique({
      where: { id: pe.id },
    });

    if (!exists) {
      await prisma.attemptPauseEvent.create({ data: pe });
      inserted.attemptPauseEvents++;
    }
  }

  for (const aa of data.attemptAnswers || []) {
    const exists = await prisma.attemptAnswer.findUnique({
      where: { id: aa.id },
    });

    if (!exists) {
      await prisma.attemptAnswer.create({ data: aa });
      inserted.attemptAnswers++;
    }
  }

  for (const ps of data.pushSubscriptions || []) {
    const exists = await prisma.pushSubscription.findUnique({
      where: { id: ps.id },
    });

    if (!exists) {
      await prisma.pushSubscription.create({ data: ps });
      inserted.pushSubscriptions++;
    }
  }

  for (const pr of data.examPublicationRequests || []) {
    const exists = await prisma.examPublicationRequest.findUnique({
      where: { id: pr.id },
    });

    if (!exists) {
      await prisma.examPublicationRequest.create({ data: pr });
      inserted.examPublicationRequests++;
    }
  }

  // Restore aircraft knowledge items before their dependent photos.
  // Optional arrays preserve compatibility with older backup files.
  for (const item of data.iafKnowledgeItems || []) {
    const exists = await prisma.iafKnowledgeItem.findUnique({
      where: { id: item.id },
    });

    if (!exists) {
      await prisma.iafKnowledgeItem.create({ data: item });
      inserted.iafKnowledgeItems++;
    }
  }

  for (const photo of data.iafKnowledgeImages || []) {
    const exists = await prisma.iafKnowledgeImage.findUnique({
      where: { id: photo.id },
    });

    if (!exists) {
      await prisma.iafKnowledgeImage.create({ data: photo });
      inserted.iafKnowledgeImages++;
    }
  }

  // Restore Motto & Facts entries. Optional array preserves old backup compatibility.
  for (const item of data.iafOverviewItems || []) {
    const exists = await prisma.iafOverviewItem.findUnique({
      where: { id: item.id },
    });

    if (!exists) {
      await prisma.iafOverviewItem.create({ data: item });
      inserted.iafOverviewItems++;
    }
  }

  // Restore Career Roadmap entries. Optional array preserves old backup compatibility.
  for (const item of data.iafRoadmapItems || []) {
    const exists = await prisma.iafRoadmapItem.findUnique({
      where: { id: item.id },
    });

    if (!exists) {
      await prisma.iafRoadmapItem.create({ data: item });
      inserted.iafRoadmapItems++;
    }
  }

  // Restore independent IAF reference data. Optional arrays preserve old backup compatibility.
  for (const item of data.iafCommands || []) {
    const exists = await prisma.iafCommand.findUnique({
      where: { id: item.id },
    });

    if (!exists) {
      await prisma.iafCommand.create({ data: item });
      inserted.iafCommands++;
    }
  }

  for (const item of data.iafRanks || []) {
    const exists = await prisma.iafRank.findUnique({
      where: { id: item.id },
    });

    if (!exists) {
      await prisma.iafRank.create({ data: item });
      inserted.iafRanks++;
    }
  }

  for (const item of data.iafOperations || []) {
    const exists = await prisma.iafOperation.findUnique({
      where: { id: item.id },
    });

    if (!exists) {
      await prisma.iafOperation.create({ data: item });
      inserted.iafOperations++;
    }
  }

  for (const item of data.contentSyncItems || []) {
    const exists = await prisma.contentSyncItem.findUnique({
      where: { id: item.id },
    });

    if (!exists) {
      await prisma.contentSyncItem.create({ data: item });
      inserted.contentSyncItems++;
    }
  }

  console.log("RESTORE_COMPLETE (non-destructive):", inserted);
}

main()
  .catch((err) => {
    console.error("Restore failed:", err.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
