import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const args = process.argv.slice(2);
  const verifyOnly = args.includes("--verify-only");
  const fileArg = args.find((a) => !a.startsWith("--"));

  if (!fileArg) {
    console.error("Usage: node scripts/db-restore.mjs <backup-file.json> [--verify-only]");
    process.exit(1);
  }

  const filePath = path.resolve(fileArg);
  if (!fs.existsSync(filePath)) {
    console.error("Backup file not found:", filePath);
    process.exit(1);
  }

  const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const data = parsed?.data;
  if (!data || !Array.isArray(data.questions) || !Array.isArray(data.exams)) {
    console.error("Invalid backup format.");
    process.exit(1);
  }

  console.log("BACKUP_READ:", parsed.counts);
  if (verifyOnly) {
    console.log("Backup structure verified (dry-run).");
    return;
  }

  // Non-destructive merge: only insert records whose ID does not already exist (never overwrite or delete existing data)
  let inserted = {
    siteSettings: 0,
    questions: 0,
    exams: 0,
    examQuestions: 0,
    testAttempts: 0,
    attemptAnswers: 0,
  };

  for (const s of data.siteSettings || []) {
    const exists = await prisma.siteSetting.findUnique({ where: { id: s.id } });
    if (!exists) {
      await prisma.siteSetting.create({ data: s });
      inserted.siteSettings++;
    }
  }

  for (const q of data.questions || []) {
    const exists = await prisma.question.findUnique({ where: { id: q.id } });
    if (!exists) {
      await prisma.question.create({ data: q });
      inserted.questions++;
    }
  }

  for (const e of data.exams || []) {
    const exists = await prisma.exam.findUnique({ where: { id: e.id } });
    if (!exists) {
      await prisma.exam.create({ data: e });
      inserted.exams++;
    }
  }

  for (const eq of data.examQuestions || []) {
    const exists = await prisma.examQuestion.findUnique({ where: { id: eq.id } });
    if (!exists) {
      await prisma.examQuestion.create({ data: eq });
      inserted.examQuestions++;
    }
  }

  for (const ta of data.testAttempts || []) {
    const exists = await prisma.testAttempt.findUnique({ where: { id: ta.id } });
    if (!exists) {
      await prisma.testAttempt.create({ data: ta });
      inserted.testAttempts++;
    }
  }

  for (const aa of data.attemptAnswers || []) {
    const exists = await prisma.attemptAnswer.findUnique({ where: { id: aa.id } });
    if (!exists) {
      await prisma.attemptAnswer.create({ data: aa });
      inserted.attemptAnswers++;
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
