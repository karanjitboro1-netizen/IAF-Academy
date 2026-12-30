import { execSync } from "node:child_process";
import { existsSync } from "node:fs";

// Load local production environment without overriding existing variables.
// Vercel environment variables always take priority.
if (process.env.VERCEL !== "1" && existsSync(".env")) {
  process.loadEnvFile(".env");
}

const dbUrl = process.env.DATABASE_URL || "";
const isVercel = process.env.VERCEL === "1";

const isPostgres =
  dbUrl.startsWith("postgres://") ||
  dbUrl.startsWith("postgresql://");

if (isVercel && !isPostgres) {
  throw new Error(
    "[IAF Prep] Production safety check failed: Vercel requires a valid PostgreSQL DATABASE_URL. SQLite fallback is blocked."
  );
}

const schemaFlag = isPostgres
  ? " --schema=prisma/schema.postgres.prisma"
  : "";

const databaseType = isPostgres ? "PostgreSQL" : "SQLite";

console.log(
  `[IAF Prep] Generating Prisma Client (${databaseType})...`
);

try {
  execSync(`npx prisma generate${schemaFlag}`, {
    stdio: "inherit",
  });

  if (process.env.SKIP_NEXT_BUILD !== "1") {
    console.log("[IAF Prep] Running Next.js production build...");
    execSync("npx next build", { stdio: "inherit" });
  }
} finally {
  // Locally, restore Prisma Client to match Next.js .env.local precedence (SQLite)
  // so `npm run dev` / `npm run start` do not receive a PostgreSQL client for a `file:` URL.
  if (!isVercel && process.env.SKIP_NEXT_BUILD !== "1") {
    try {
      const restoreEnv = { ...process.env };
      delete restoreEnv.DATABASE_URL;
      execSync("node scripts/ensure-prisma-client.mjs", {
        stdio: "inherit",
        env: restoreEnv,
      });
    } catch {
      console.warn(
        "[IAF Prep] Could not auto-restore local SQLite Prisma Client (stop running dev server and run `npx prisma generate`)."
      );
    }
  }
}
