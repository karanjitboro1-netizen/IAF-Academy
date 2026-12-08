# IAF Prep – Final Production Deployment Guide (Online Examination Only + PWA)

This guide covers deploying **IAF Prep – Indian Air Force Academy** over **HTTPS** so your younger brother can install it as a native-style app (**PWA**) on both **Windows 11 PC** and **Android Mobile**, sharing **one central PostgreSQL database** in **Online Examination Only** mode.

---

## Architecture Summary
- **Mode**: **Online Examination Only** (all exams, countdown timer, answer saving, automatic evaluation, and test history sync directly with the shared database).
- **PWA Installability**: Supported on **Windows 11 (Edge/Chrome)** and **Android (Chrome)** via `/manifest.webmanifest`, PNG icons (`/icons/*`), and Service Worker (`/sw.js`). When offline, `/offline.html` informs the user that internet connectivity is required for online examinations.
- **Database Switching**: `scripts/build-prod.mjs` automatically selects SQLite locally (`file:./dev.db`) and PostgreSQL in production (`postgresql://...`).

---

## Recommended Easiest Deployment: **Vercel + Neon PostgreSQL (Free Tier, Automatic HTTPS)**

### Step 1: Create Shared PostgreSQL Database (Neon)
1. Create a free account at [https://neon.tech](https://neon.tech) and create a project named `iaf-prep`.
2. Copy the PostgreSQL connection string (`DATABASE_URL`, starting with `postgresql://...`).

### Step 2: Push Schema & Migrate/Seed Data to Neon PostgreSQL
Run from `C:\Users\Karanjit Boro\Desktop\iaf-academy` in PowerShell (your local `prisma/dev.db` stays completely untouched):

1. First, create a fresh local backup snapshot (if you haven't already):
   ```powershell
   npm.cmd run db:backup
   ```
2. Push the PostgreSQL schema and restore your exact existing exams, questions, and test history non-destructively into Neon:
   ```powershell
   $env:DATABASE_URL="<YOUR_NEON_POSTGRES_URL>"
   npx.cmd prisma db push --schema=prisma/schema.postgres.prisma
   npx.cmd prisma generate --schema=prisma/schema.postgres.prisma
   node scripts/db-restore.mjs backups\<your-backup-file>.json
   ```
   *(If you ever want a fresh seed only, `npx.cmd tsx prisma/seed.ts` also seeds safely without duplicating. `db-restore.mjs` never overwrites or deletes existing production rows.)*

### Step 3: Push to Private GitHub Repository
Initialize Git (if not already initialized) and push to a **private** GitHub repository. `.gitignore` already excludes `.env`, `node_modules`, and `prisma/dev.db`.

### Step 4: Deploy on Vercel (Automatic HTTPS)
1. Sign in at [https://vercel.com](https://vercel.com) → **Add New Project** → import your private GitHub repository.
2. In **Environment Variables**, add:
   - `DATABASE_URL` = your Neon `postgresql://...` connection string
   - `AUTH_SECRET` = a strong random 32+ character string
   - `CADET_USERNAME` = `cadet` (or your chosen ID)
   - `CADET_PASSWORD` = your strong passcode for your brother
   - `MENTOR_USERNAME` = `mentor`
   - `MENTOR_PASSWORD` = your strong admin passcode
3. Click **Deploy**. Vercel automatically builds with `npm run build` (`scripts/build-prod.mjs`) and provisions HTTPS (`https://your-app.vercel.app`).
4. Verify `/api/health` returns `{"ok":true,"app":"IAF Prep","database":"connected"}`.

### Step 5: Install **IAF Prep** on Windows 11 & Android
- **Windows 11 PC (Edge or Chrome)**: Open `https://your-app.vercel.app` → click **Install App** in the header (or the browser address bar install icon).
- **Android Mobile (Chrome)**: Open `https://your-app.vercel.app` → tap **Install App** (or Chrome `⋮` menu → **Install app**).
- Sign in on either device with `cadet` / your passcode — all tests, marks, and history stay synchronized in real time.

---

## Local Pre-Deployment Check (Optional)
Before pushing online, you can always verify locally on Windows 11:
```powershell
npm.cmd run lint
npm.cmd run build
npx.cmd next start -p 3000
```
Open [http://localhost:3000](http://localhost:3000).
