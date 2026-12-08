import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const outDir = path.join(process.cwd(), "backups");
  fs.mkdirSync(outDir, { recursive: true });

  const [
    siteSettings,
    questions,
    exams,
    examQuestions,
    testAttempts,
    attemptAnswers,
  ] = await Promise.all([
    prisma.siteSetting.findMany(),
    prisma.question.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.exam.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.examQuestion.findMany({ orderBy: { orderIndex: "asc" } }),
    prisma.testAttempt.findMany({ orderBy: { startedAt: "asc" } }),
    prisma.attemptAnswer.findMany(),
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
    version: 1,
    createdAt: new Date().toISOString(),
    counts: {
      siteSettings: siteSettings.length,
      questions: questions.length,
      exams: exams.length,
      examQuestions: examQuestions.length,
      testAttempts: testAttempts.length,
      attemptAnswers: attemptAnswers.length,
    },
    data: {
      siteSettings,
      questions,
      exams,
      examQuestions,
      testAttempts,
      attemptAnswers,
    },
  };

  fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), "utf8");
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
