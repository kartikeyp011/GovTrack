# GovTrack — Personal Recruitment & Exam Tracker

**GovTrack** is a local-first personal government recruitment and exam tracking application built with Next.js `16.5.3` (App Router), React `19.3.1`, TypeScript `5.9.3`, Tailwind CSS `4.3.3`, Prisma ORM `6.19.3`, SQLite, Zod, and ExcelJS.

It runs locally on your Windows computer without requiring cloud hosting, remote databases, user authentication, or an internet connection for ordinary record management.

---

## Features

- **Six Recruitment Categories:** Notification To Come, Rejected Posts, To Apply, Upcoming Exam, Waiting for Results, Declared Results.
- **Lossless Category Movement:** Move records between categories without losing fields specific to other stages.
- **Flexible Dates & Timelines:** Supports exact calendar dates (`YYYY-MM-DD`, stored without timezone shifts), approximate timelines (e.g., `"Q2 2026"`, `"12-Jan-26"`), and unknown dates.
- **Deadline Urgency Indicators:** Exact application closing dates are highlighted **Red** (overdue or closing today), **Amber** (closing within 7 days), or **Neutral** (later, approximate, or unknown).
- **Duplicate Warnings:** Warns when an active record shares the same Institute and Post, allowing deliberate confirmation when intentional.
- **Archive & Indefinite Change History:** Soft-archive with original category restoration, explicit permanent deletion with confirmation, and an append-only audit log (`CREATE`, `UPDATE`, `CATEGORY_CHANGE`, `ARCHIVE`, `RESTORE`, `DELETE`).
- **8-Sheet Excel Synchronization (`Recruitment_Tracker.xlsx`):** Automatic post-mutation sync and manual export/retry with frozen headers, auto-filters, Excel Date cells, clickable URLs, multiline wrapping, and formula escaping.
- **Weekly Friday Backups & Safe Restoration:** Transaction-safe SQLite snapshots (`VACUUM INTO`), `PRAGMA integrity_check`, SHA-256 verification, missed-backup check on startup, and 30-backup retention.

---

## Prerequisites

- **Node.js:** v20+ (verified on `v24.16.0`)
- **npm:** v10+ (verified on `11.18.0`)
- **OS:** Windows

---

### Quick Windows Launcher

Double-click `Start-GovTrack.bat` in the project root (or create a Desktop shortcut to it). It applies any pending migrations, starts the production server minimized, and opens GovTrack in Edge/Chrome App Mode at `http://localhost:3000`. Use `Stop-GovTrack.bat` to stop the background server window.

---

## Installation & Startup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Ensure `.env` exists at the project root:
   ```env
   DATABASE_URL="file:../data/govtrack.db"
   ```
   *(Never commit `.env` to Git.)*
3. Run database migrations (creates `data/govtrack.db` if not present):
   ```bash
   npx prisma migrate deploy
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000).

*(Optional)* For a production build and run:
```bash
npm run build
npm run start
```

---

## Database Setup & Migrations

- **Location:** `data/govtrack.db` (stored outside `public/` and excluded from Git).
- **Authoritative Source:** SQLite is the single source of truth.
- **Safety Rule:** Never run `prisma migrate reset` or `prisma db push --force-reset` on a database containing user data.
- **Initial Data Import:** Open **Settings -> Initial Recruitment Data -> Import Initial Data** (or `POST /api/seed`) to idempotently import the 58 initial recruitment records without overwriting or duplicating existing records.

---

## Excel Workbook Location & Behaviour

- **Location:** `data/Recruitment_Tracker.xlsx` (outside `public/`).
- **Worksheets (8):** `Notification To Come`, `Rejected Posts`, `To Apply`, `Upcoming Exam`, `Waiting for Results`, `Declared Results`, `Archive`, `Change History`.
- **Auto-Sync & Lock Handling:** Every record mutation commits to SQLite first, then updates `Recruitment_Tracker.xlsx` via atomic temp-file replacement while keeping `data/Recruitment_Tracker.xlsx.previous.bak`. If the workbook is open/locked in Microsoft Excel, your database change is preserved, sync is marked pending, and a **Retry Excel Sync** banner appears in the UI.
- **Direction:** The workbook is an application-generated export; editing the `.xlsx` file directly in Excel does not automatically update SQLite.

---

## Backup & Restoration

- **Schedule:** Weekly backups on **Friday**, retaining the latest **30** weekly backups in `backups/`.
- **Startup Check:** Because a local web app cannot run background tasks while closed, GovTrack checks on startup whether the latest Friday backup was missed and creates it automatically.
- **Backup Contents:** Each backup includes `govtrack-<kind>-<timestamp>.db` (created via `VACUUM INTO` after `PRAGMA integrity_check`) and a `.meta.json` file with SHA-256 checksum and record counts.
- **Restoration (UI):** Open **Settings -> Backup & Recovery**, click **Restore** on a backup, and confirm. GovTrack verifies the SQLite header and SHA-256 checksum and saves a `.pre-restore.<timestamp>.db` safety snapshot in `data/` before replacing `data/govtrack.db`.
- **Manual CLI Restoration (if app won't start):**
  1. Stop the Next.js server.
  2. Copy your chosen `backups/govtrack-*.db` file to `data/govtrack.db` (saving a copy of the old `data/govtrack.db` first).
  3. Restart `npm run dev` or `npm run start`.

---

## Troubleshooting & Known Limitations

- **Missed-backup timing:** Weekly Friday backups rely on the startup check when the app is opened; no background OS service is installed.
- **Bidirectional Excel sync:** Not implemented; SQLite -> Excel is one-way.
- **`npm audit` warnings:** Existing advisories are in dev/CLI tooling (`prisma` `@prisma/config` transitive deps) and `exceljs` transitive deps (`archiver`/`fstream`/`glob`). Do **not** run `npm audit fix --force` as it would force breaking major upgrades (e.g., Prisma 6 -> 8).
- **Turbopack `package-lock.json` warning:** If a parent directory above the repo contains an unrelated `package-lock.json`, Next.js logs a harmless warning; `outputFileTracingRoot` or `turbopack.root` can be set in `next.config.ts` if desired.
