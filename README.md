# GovTrack — Personal Recruitment & Exam Tracker

**GovTrack** is a local-first personal recruitment and government-exam tracking application built with Next.js (App Router), TypeScript, Tailwind CSS, Prisma ORM, and SQLite.

> **Current Status:** Milestone 0 (Audit & Planning). The visual dashboard shell is in place with placeholder data; database integration, Excel sync, and backups will be implemented in Milestones 1–8.

---

## Features (Planned & In Progress)

- **Six Recruitment Categories:** Notification To Come, Rejected Posts, To Apply, Upcoming Exam, Waiting for Results, Declared Results.
- **Lossless Category Movement:** Move records across stages without losing category-specific fields.
- **Duplicate Warnings:** Alerts when an active record shares the same Institute and Post, with explicit override.
- **Archive & Change History:** Soft-archive with original category restoration and an indefinite audit log.
- **SQLite Source of Truth:** Local SQLite database stored outside `public/`.
- **Excel Synchronization:** 8-worksheet `Recruitment_Tracker.xlsx` export with automatic sync and lock-safe retry.
- **Weekly Backups:** Friday backup schedule with startup missed-backup check and 30-backup retention.

---

## Prerequisites

- **Node.js:** v20+ (verified on `v24.16.0`)
- **npm:** v10+ (verified on `11.18.0`)
- **OS:** Windows (local-first desktop usage)

---

## Installation & Development Startup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Ensure `.env` exists at the project root with `DATABASE_URL` configured (never commit `.env` to Git).
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

---

## Database Setup & Migrations

*(To be activated in Milestone 1)*

- Prisma 6 (`prisma` and `@prisma/client`) is configured with SQLite via `prisma/schema.prisma` and `prisma.config.ts`.
- Never use destructive reset commands (`prisma migrate reset` or `prisma db push --force-reset`) on a database containing user data.

---

## Excel Workbook Location & Behaviour

*(To be implemented in Milestone 5)*

- Generated workbook: `data/Recruitment_Tracker.xlsx` (outside `public/`).
- Contains 8 worksheets: the 6 recruitment categories, `Archive`, and `Change History`.
- SQLite is authoritative; if the Excel file is open/locked in Microsoft Excel, database changes are preserved and sync is marked pending for retry.

---

## Backup & Restoration

*(To be implemented in Milestone 6)*

- Weekly backups are scheduled for **Friday** and checked on application startup if the app was closed on Friday.
- Backups are stored in `backups/` (outside `public/`), retaining the latest 30 weekly backups.
- **Limitation:** Because this is a local web application without an external OS background service, scheduled backups cannot run while the application is closed; missed backups are caught at next startup.

---

## Troubleshooting & Known Limitations

- **`npm audit` warnings:** Currently reports 4 high-severity vulnerabilities in `prisma` CLI's transitive dependencies (`@prisma/config` -> `deepmerge-ts`, `effect`). Fixing via `npm audit fix --force` would upgrade Prisma to v8 (breaking major change). Keep Prisma 6 pinned until intentionally upgrading.
- **Milestone 0 state:** Dashboard metrics and lists currently display sample placeholders until Milestones 1–3 are completed.
