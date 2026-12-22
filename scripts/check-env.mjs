import fs from "node:fs";
import path from "node:path";

// Load .env manually without printing any secret values
const envPath = path.join(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const checks = [
  {
    name: "DATABASE_URL",
    ok: Boolean(process.env.DATABASE_URL),
    note: process.env.DATABASE_URL?.startsWith("postgres")
      ? "SET (PostgreSQL - Cloud Ready)"
      : process.env.DATABASE_URL?.startsWith("file:")
      ? "SET (SQLite Local - use Neon PostgreSQL URL on Vercel)"
      : "MISSING",
  },
  {
    name: "AUTH_SECRET",
    ok: Boolean(process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 32),
    note: !process.env.AUTH_SECRET
      ? "MISSING"
      : process.env.AUTH_SECRET.length >= 32
      ? `SET (${process.env.AUTH_SECRET.length} chars)`
      : `TOO_SHORT (${process.env.AUTH_SECRET.length} chars, need >= 32)`,
  },
  {
    name: "CADET_USERNAME",
    ok: Boolean(process.env.CADET_USERNAME),
    note: process.env.CADET_USERNAME ? "SET" : "MISSING",
  },
  {
    name: "CADET_PASSWORD",
    ok: Boolean(process.env.CADET_PASSWORD && process.env.CADET_PASSWORD.length >= 8),
    note: process.env.CADET_PASSWORD ? `SET (${process.env.CADET_PASSWORD.length} chars)` : "MISSING",
  },
  {
    name: "MENTOR_USERNAME",
    ok: Boolean(process.env.MENTOR_USERNAME),
    note: process.env.MENTOR_USERNAME ? "SET" : "MISSING",
  },
  {
    name: "MENTOR_PASSWORD",
    ok: Boolean(process.env.MENTOR_PASSWORD && process.env.MENTOR_PASSWORD.length >= 8),
    note: process.env.MENTOR_PASSWORD ? `SET (${process.env.MENTOR_PASSWORD.length} chars)` : "MISSING",
  },
  {
    name: "OWNER_USERNAME",
    ok: Boolean(process.env.OWNER_USERNAME),
    note: process.env.OWNER_USERNAME ? "SET" : "MISSING",
  },
  {
    name: "OWNER_PASSWORD",
    ok: Boolean(process.env.OWNER_PASSWORD && process.env.OWNER_PASSWORD.length >= 8),
    note: process.env.OWNER_PASSWORD
      ? `SET (${process.env.OWNER_PASSWORD.length} chars)`
      : "MISSING",
  },
];

for (const c of checks) {
  console.log(`${c.ok ? "PASS" : "FAIL"} | ${c.name} | ${c.note}`);
}

const allOk = checks.every((c) => c.ok);
if (!allOk) process.exit(1);
