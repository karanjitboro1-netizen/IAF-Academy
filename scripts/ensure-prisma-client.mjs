import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import nextEnv from "@next/env";

const { loadEnvConfig } = nextEnv;

const isProd = process.argv.includes("--prod");
const forceSchema = process.argv.find((arg) => arg.startsWith("--schema="));

// Load environment files using Next.js precedence (.env.local overrides .env)
if (!forceSchema) {
  const prevNodeEnv = process.env.NODE_ENV;
  if (isProd && !prevNodeEnv) {
    process.env.NODE_ENV = "production";
  }
  loadEnvConfig(process.cwd(), !isProd);
}

const dbUrl = process.env.DATABASE_URL || "";
const isPostgres =
  dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://");

const targetProvider =
  forceSchema === "--schema=prisma/schema.postgres.prisma"
    ? "postgresql"
    : forceSchema === "--schema=prisma/schema.prisma"
      ? "sqlite"
      : isPostgres
        ? "postgresql"
        : "sqlite";

const targetSchema =
  targetProvider === "postgresql"
    ? "prisma/schema.postgres.prisma"
    : "prisma/schema.prisma";

const generatedSchemaPath = path.join(
  process.cwd(),
  "node_modules",
  ".prisma",
  "client",
  "schema.prisma"
);

let currentProvider = null;
if (existsSync(generatedSchemaPath)) {
  const generatedContent = readFileSync(generatedSchemaPath, "utf8");
  const match = generatedContent.match(
    /datasource\s+db\s*\{[\s\S]*?provider\s*=\s*"([^"]+)"/
  );
  if (match) {
    currentProvider = match[1];
  }
}

if (currentProvider !== targetProvider) {
  console.log(
    `[IAF Prep] Syncing Prisma Client (${currentProvider ?? "missing"} -> ${targetProvider}) using ${targetSchema}...`
  );
  execSync(`npx prisma generate --schema=${targetSchema}`, {
    stdio: "inherit",
  });
}
