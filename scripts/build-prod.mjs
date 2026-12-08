import { execSync } from "node:child_process";

const dbUrl = process.env.DATABASE_URL || "";
const isPostgres =
  dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://");
const schemaFlag = isPostgres
  ? " --schema=prisma/schema.postgres.prisma"
  : "";

console.log(
  `[IAF Prep] Generating Prisma Client (${isPostgres ? "PostgreSQL" : "SQLite"})...`
);
execSync(`npx prisma generate${schemaFlag}`, { stdio: "inherit" });

if (process.env.SKIP_NEXT_BUILD !== "1") {
  console.log("[IAF Prep] Running Next.js production build...");
  execSync("npx next build", { stdio: "inherit" });
}
