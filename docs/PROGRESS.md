# GovTrack — Development Progress Log

## Current Milestone
**Milestone 2 — Core Record Operations** (Completed — awaiting user approval for Milestone 3)

---

## Completed Tasks

### Milestone 2 — Core Record Operations
- Created `src/lib/errors.ts` with typed `AppError`, `NotFoundError`, `ValidationError`, `DuplicateWarningError`, and `toErrorResponse` helper.
- Created `src/lib/services/history.ts` for transactional `ChangeHistory` logging (`CREATE`, `UPDATE`, `CATEGORY_CHANGE`, `ARCHIVE`, `RESTORE`, `DELETE`) and querying.
- Created `src/lib/services/records.ts` with:
  - Transactional CRUD (`createRecord`, `listRecords`, `getRecordById`, `updateRecord`, `deleteRecordPermanently`)
  - Lossless `moveRecordCategory` (preserves all stored fields across category transitions)
  - Case-insensitive active duplicate detection (`findActiveDuplicates`) with explicit `confirmDuplicate` override
  - Archive & restore (`archiveRecord`, `restoreRecord`) recording `archivedAt` and `originalCategory`
  - Distinct Pay Level suggestions (`getPayLevelSuggestions`)
- Fixed SQLite path resolution in `src/lib/db.ts` (`resolveDatabaseUrl`) so Next.js server runtime and Prisma CLI both resolve `data/govtrack.db` identically.
- Created 7 Next.js App Router API routes:
  - `GET/POST /api/records`
  - `GET/PATCH/DELETE /api/records/[id]`
  - `POST /api/records/[id]/move`
  - `POST /api/records/[id]/archive`
  - `POST /api/records/[id]/restore`
  - `GET /api/history`
  - `GET /api/suggestions/pay-levels`
- Verified all operations end-to-end against SQLite via a live `next start` test run.

### Milestone 1 — Database Foundation
- Configured Prisma 6 + SQLite (`data/govtrack.db`), applied initial migration `20261224043713_init`, and added `src/lib/db.ts` and `src/lib/validation/record.ts`.

### Milestone 0 — Audit, Documentation, and Plan
- Completed repository audit, version checks, `npm audit` diagnosis, and initial documentation.

---

## Files Created or Modified (Milestone 2)
- `src/lib/db.ts` (updated: added `resolveDatabaseUrl()` for consistent Next.js + Prisma CLI SQLite path resolution)
- `src/lib/errors.ts` (created: typed error classes and JSON error responder)
- `src/lib/services/history.ts` (created: audit log service)
- `src/lib/services/records.ts` (created: core record CRUD, move, duplicate check, archive/restore, suggestions)
- `src/app/api/records/route.ts` (created)
- `src/app/api/records/[id]/route.ts` (created)
- `src/app/api/records/[id]/move/route.ts` (created)
- `src/app/api/records/[id]/archive/route.ts` (created)
- `src/app/api/records/[id]/restore/route.ts` (created)
- `src/app/api/history/route.ts` (created)
- `src/app/api/suggestions/pay-levels/route.ts` (created)
- `docs/PROGRESS.md` (updated for Milestone 2)

---

## Commands Run & Results
| Command | Result | Notes |
| --- | --- | --- |
| `npm run build` | Passed | Built all 7 API routes cleanly after `src/lib/db.ts` fix |
| Live API integration test (`next start -p 3099`) | Passed (`ALL_MILESTONE_2_API_CHECKS_PASSED { opsCount: 5 }`) | Verified create (201), duplicate warning (409), confirmed duplicate (201), lossless move, archive/restore, pay-level suggestions, permanent delete, and 5 `ChangeHistory` operations |
| `npx tsc --noEmit` | Passed | 0 errors |
| `npm run lint` | Passed | 0 errors, 1 pre-existing warning (`Plus` unused in `src/app/page.tsx:13`) |
| `git status` | Verified | No `.env`, `data/`, or `src/generated/prisma/` files tracked |

---

## Next Milestone & Exact Next Steps
**Milestone 3 — Connect the Existing UI**
1. Replace hardcoded demo state in `src/app/page.tsx` with live API data from `/api/records`, `/api/history`, and `/api/suggestions/pay-levels`.
2. Build modular UI components under `src/components/` for category tables/lists, search/sort/filter, grouped Add/Edit forms, duplicate warning confirmation, row-click detail drawer/modal, three-dot action menus, Archive view, and Change History view.
3. Preserve the pastel pink/cream visual identity, left icon sidebar, and global square corners (`border-radius: 0 !important`).
