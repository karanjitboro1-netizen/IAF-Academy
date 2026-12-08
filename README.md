# IAF Prep – Indian Air Force Academy (Online CBT & PWA Portal)

A private, bilingual (**English & हिन्दी**), installable Progressive Web App (**PWA**) for **Online Examinations Only**, built for **Windows 11 PC** and **Android Mobile** using one shared database.

---

## Core Features
- **Online Examination Only**: Live server-synced countdown timer (`expiresAt`), instant answer persistence (`PATCH /api/attempts/[id]`), server-side evaluation, and real-time database history.
- **Installable PWA (`IAF Prep`)**: Web App Manifest (`/manifest.webmanifest`), PNG icons (`/icons/*`), Service Worker (`/sw.js`), and Install App button for Windows 11 and Android Chrome.
- **Private Cadet & Mentor Authentication**: Signed `HttpOnly` JWT cookies, zero public registration, `noindex` headers + `robots.txt`.
- **7 Subjects**: Mathematics, Science, English, **Hindi (हिंदी)**, Reasoning, General Knowledge, and IAF & Defence Awareness.
- **Daily Practice Tests & Sunday Full-Length / Grand Mocks**: Official color-coded Question Palette, bilingual **EN / हिन्दी / Both** switching, and detailed question-by-question explanations.
- **Mentor Admin Panel**: Add, edit, and delete bilingual MCQs, bulk JSON import, and multi-subject mock builder.

---

## Running Locally on Windows 11 PC

```powershell
npx.cmd next start -p 3000
```
Open [http://localhost:3000](http://localhost:3000) in Edge or Chrome.

For full HTTPS cloud deployment instructions (Vercel + Neon PostgreSQL) for both Windows 11 and Android, see [DEPLOYMENT.md](./DEPLOYMENT.md).
