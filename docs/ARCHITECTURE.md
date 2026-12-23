# GovTrack — Architecture & Implementation Roadmap

## 1. Tech Stack & Environment

- **Framework:** Next.js `16.5.3` (App Router, Turbopack)
- **Language:** TypeScript `5.9.3` (strict mode)
- **UI & Styling:** React `19.3.1`, Tailwind CSS `4.3.3`, `lucide-react`
- **ORM & Database:** Prisma `6.19.3` (`@prisma/client` `6.19.3`) with SQLite
- **Excel Generation (planned Milestone 5):** `exceljs`
- **Validation (planned Milestone 1):** `zod`

---

## 2. Planned Directory Structure

```text
recruitment-tracker/
├── data/                       # Local SQLite DB & sync state (gitignored, outside public/)
├── backups/                    # Weekly SQLite backups & metadata (gitignored, outside public/)
├── docs/                       # Project requirements, architecture, and progress logs
├── prisma/
│   ├── schema.prisma           # Prisma 6 SQLite schema
│   └── migrations/             # Non-destructive schema migrations
├── src/
│   ├── app/                    # Next.js App Router pages & API route handlers
│   ├── components/             # Reusable UI components (dashboard, tables, forms, modals)
│   ├── generated/prisma/       # Generated Prisma Client (gitignored)
│   └── lib/
│       ├── db.ts               # Prisma client singleton
│       ├── validation/         # Zod schemas & category-specific rules
│       ├── services/           # Server-side business logic (records, history, duplicates)
│       ├── excel/              # ExcelJS workbook generator & safe sync queue
│       └── backup/             # Weekly Friday backup & integrity verification
├── prisma.config.ts            # Prisma 6 configuration
└── .env                        # Local DATABASE_URL (gitignored)
```

---

## 3. Data Model Design (Planned for Milestone 1)

### `RecruitmentRecord` (Unified Model)
- `id`: String (CUID or UUID, stable identifier)
- `category`: Enum/String (`NOTIFICATION_TO_COME`, `REJECTED_POSTS`, `TO_APPLY`, `UPCOMING_EXAM`, `WAITING_FOR_RESULTS`, `DECLARED_RESULTS`)
- `institute`: String (required)
- `post`: String (required — covers Post / Post/Exam)
- `notificationNumber`: String? (preserved verbatim)
- `payLevel`: String? (free text)
- `vacancies`: String? (free text or count string to handle varied formats)
- `fees`: String? (free text)
- `startDate`: String? / Date-aware fields (exact `YYYY-MM-DD` vs approximate timeline text)
- `closingDate`: String? + exact-date indicator fields
- `examDate`: String?
- `expectedDate`: String? (for Notification To Come / Expected Timeline)
- `resultDate`: String?
- `duration`: String?
- `syllabus`: String? (multiline)
- `rejectionReason`: String?
- `nextStage`: String?
- `result`: String?
- `notificationUrl`: String?
- `applicationUrl`: String?
- `notes`: String?
- `isArchived`: Boolean (default `false`)
- `archivedAt`: DateTime?
- `originalCategory`: String?
- `isSeedData`: Boolean (default `false`, distinguishes initial seed records)
- `createdAt`: DateTime
- `updatedAt`: DateTime

*Note on Date Representation:* Exact dates (`YYYY-MM-DD`) will be stored cleanly without local-timezone midnight shifts, alongside optional approximate/text date fields so `"12-Jan-26"` or `"Q2 2026"` are never coerced into invalid ISO dates.

### `ChangeHistory`
- `id`: String
- `recordId`: String (kept even if record is permanently deleted, so no cascading delete of audit logs)
- `recordLabel`: String (snapshot of Institute — Post for deleted-record readability)
- `operation`: String (`CREATE`, `UPDATE`, `CATEGORY_CHANGE`, `ARCHIVE`, `RESTORE`, `DELETE`)
- `summary`: String
- `changesJson`: String? (JSON diff of changed fields)
- `createdAt`: DateTime

### `AppMetadata` / `SyncState`
- Tracks Excel sync status (`lastSyncedAt`, `pendingSync`, `lastSyncError`), backup history (`lastBackupPeriod`, `lastBackupAt`), and seed-import completion flag.

---

## 4. Key Architectural Decisions

1. **Unified Table vs. 6 Category Tables:** A single `RecruitmentRecord` table guarantees lossless category transitions—moving a record from `To Apply` to `Upcoming Exam` or `Rejected Posts` never drops fields.
2. **SQLite Authoritative, Excel Derived:** All writes commit to SQLite inside Prisma transactions (`$transaction`) first. Excel sync runs afterward; if `Recruitment_Tracker.xlsx` is locked by Excel, the DB commit succeeds and `SyncState.pendingSync` is marked `true` for retry.
3. **Atomic File Replacement:** Excel exports write to a temporary file first, preserve a `.bak` of the previous valid workbook, and atomically rename into place.
4. **Startup Missed-Backup Check:** Because Next.js has no background OS daemon when closed, a server-side startup/health check inspects whether Friday's weekly backup for the current ISO week has been created and runs it if missed, pruning beyond 30 backups.

---

## 5. Mandatory Implementation Roadmap

### Milestone 0 — Audit, Documentation, and Plan (Current)
- **Prerequisites:** Existing Next.js + Prisma 6 workspace.
- **Scope:** Inspect repo, versions, `npm audit`, Prisma config, `.gitignore`, and dashboard; create `AGENTS.md`, `README.md`, `docs/REQUIREMENTS.md`, `docs/ARCHITECTURE.md`, `docs/PROGRESS.md`.
- **Acceptance Criteria:** All docs created/updated; no feature code or destructive DB commands executed.
- **Test Commands:** `npx tsc --noEmit`, `npm run lint`, `npx prisma validate`.

### Milestone 1 — Database Foundation
- **Prerequisites:** Milestone 0 approved.
- **Files likely to change:** `prisma/schema.prisma`, `.env`, `package.json` (add `zod`, ensure `dotenv` is explicit), `src/lib/db.ts`, `src/lib/validation/`, `prisma/migrations/`.
- **Steps:**
  1. Configure `DATABASE_URL` to store SQLite DB in `data/govtrack.db` (outside `public/`).
  2. Define `RecruitmentRecord`, `ChangeHistory`, and `AppState` models in `prisma/schema.prisma`.
  3. Run initial Prisma migration (`npx prisma migrate dev --name init`) and generate Prisma Client.
  4. Create `src/lib/db.ts` singleton and base Zod validation schemas.
  5. Verify basic CRUD via a verification script.
- **Acceptance Criteria:** Migration succeeds cleanly; `data/govtrack.db` created and gitignored; Prisma Client queries work; `tsc` and `lint` pass.
- **Test Commands:** `npx prisma validate`, `npx prisma migrate status`, `npx tsc --noEmit`, `npm run lint`.
- **Risks & Rollback:** Path resolution differences between `prisma.config.ts` and Next.js runtime; rollback by reverting schema/migration before any user data exists.

### Milestone 2 — Core Record Operations
- **Prerequisites:** Milestone 1 complete.
- **Files likely to change:** `src/lib/services/records.ts`, `src/lib/services/history.ts`, `src/lib/validation/`, `src/app/api/records/**`.
- **Steps:**
  1. Implement server-side CRUD services with Prisma `$transaction`.
  2. Implement category-specific validation & lossless category movement.
  3. Implement duplicate detection (`Institute` + `Post` in active categories) with explicit override flag.
  4. Implement archive, restore, permanent delete, and `ChangeHistory` logging.
  5. Expose Next.js App Router API routes with structured error handling.
- **Acceptance Criteria:** All CRUD, move, duplicate warning/override, archive/restore, and history operations verified against SQLite and persist across restarts.
- **Test Commands:** API/service integration test script + `npx tsc --noEmit` + `npm run lint`.

### Milestone 3 — Connect the Existing UI
- **Prerequisites:** Milestone 2 complete.
- **Files likely to change:** `src/app/page.tsx`, `src/components/**`, `src/app/layout.tsx`.
- **Steps:**
  1. Replace hardcoded demo state in `src/app/page.tsx` with live API/DB data.
  2. Build category views (search, sort, filter, table/list, empty states).
  3. Build grouped Add/Edit forms with Pay Level suggestions and duplicate warning prompt.
  4. Build row-click detail drawer/modal and three-dot action menu (Edit, Move, Archive, Delete).
  5. Preserve pastel pink/cream design and square corners (`border-radius: 0`).
- **Acceptance Criteria:** All 6 categories + Archive + Change History work end-to-end in UI; loading, empty, error, and validation states handled cleanly.
- **Test Commands:** `npx tsc --noEmit`, `npm run lint`, `npm run build`, manual browser verification at `http://localhost:3000`.

### Milestone 4 — Dashboard and Usability
- **Prerequisites:** Milestone 3 complete.
- **Files likely to change:** `src/app/page.tsx`, `src/components/dashboard/**`.
- **Steps:**
  1. Wire real summary counts (total, to apply, upcoming exams, notifications soon, recently updated, closing soon).
  2. Implement exact-date deadline indicators (Red = overdue/today, Amber = <= 7 days, Neutral = later/unknown/approximate).
  3. Refine responsive layout, keyboard navigation, and accessibility labels.
- **Acceptance Criteria:** Dashboard reflects live DB state accurately; deadline colors only apply to exact dates; no decorative/dead buttons remain.
- **Test Commands:** `npx tsc --noEmit`, `npm run lint`, `npm run build`.

### Milestone 5 — Excel Workbook
- **Prerequisites:** Milestone 4 complete.
- **Files likely to change:** `package.json` (add `exceljs`), `src/lib/excel/**`, `src/app/api/excel/**`, UI export/sync status indicator.
- **Steps:**
  1. Install `exceljs` and implement 8-sheet generator (`Recruitment_Tracker.xlsx` in `data/`).
  2. Implement formatting: column widths, frozen headers, filters, Excel dates, clickable URLs, multiline wrapping, formula-injection escaping.
  3. Implement atomic write + `.bak` previous version + lock/error detection + `SyncState` tracking + manual retry UI.
  4. Trigger non-blocking auto-sync after DB mutations.
- **Acceptance Criteria:** All 8 sheets generate accurately; locked file does not roll back DB writes and allows clean retry.
- **Test Commands:** Excel generation & lock-recovery verification script + `npm run build`.

### Milestone 6 — Backup and Restoration
- **Prerequisites:** Milestone 5 complete.
- **Files likely to change:** `src/lib/backup/**`, `src/app/api/backup/**`, UI backup status/restore trigger.
- **Steps:**
  1. Implement Friday weekly backup logic + startup missed-backup check.
  2. Store timestamped backups + metadata in `backups/` (retain latest 30).
  3. Implement SQLite integrity check (`PRAGMA integrity_check`) and safe restore flow.
  4. Test restoration against a disposable test database copy.
- **Acceptance Criteria:** Missed Friday backup runs on startup; 30-backup retention enforced; restore verified on disposable DB.
- **Test Commands:** Backup/restore verification script + `npm run build`.

### Milestone 7 — Initial Data and Migration
- **Prerequisites:** Milestone 6 complete.
- **Files likely to change:** `src/lib/seed/**` or `prisma/seed.ts`, `src/app/api/seed/**`.
- **Steps:**
  1. Encode the user's known initial records faithfully without inventing missing fields.
  2. Make import idempotent (check existing records / `isSeedData` flag; never overwrite user edits).
  3. Test duplicate handling and incomplete records.
- **Acceptance Criteria:** Initial records import cleanly once; re-running import creates zero duplicates and preserves user edits.
- **Test Commands:** Idempotent seed verification script + `npm run build`.

### Milestone 8 — Hardening and Release Readiness
- **Prerequisites:** Milestone 7 complete.
- **Steps:**
  1. Run full `tsc`, `eslint`, `npm run build`, and `npm audit` review.
  2. End-to-end verification of CRUD, move, archive, Excel sync/retry, and backup/restore.
  3. Update `README.md`, `docs/ARCHITECTURE.md`, and `docs/PROGRESS.md` with final known limitations.
- **Acceptance Criteria:** Zero type/lint/build errors; all core workflows verified; docs complete.
- **Test Commands:** `npx tsc --noEmit`, `npm run lint`, `npm run build`.
