# GovTrack — Development Progress Log

## Current Milestone
**Milestone 1 — Database Foundation** (Completed — awaiting user approval for Milestone 2)

---

## Completed Tasks

### Milestone 1 — Database Foundation
- Installed `zod` (runtime validation) and `dotenv` (dev dependency for `prisma.config.ts`).
- Configured `.env` to store the SQLite database at `data/govtrack.db` (outside `public/` and excluded from Git).
- Defined `RecruitmentRecord`, `ChangeHistory`, and `AppState` models (with `RecordCategory` and `ChangeOperation` enums) in `prisma/schema.prisma`.
- Applied initial migration `20261224043713_init` via `npx prisma migrate dev --name init` and generated Prisma Client to `src/generated/prisma`.
- Created `src/lib/db.ts` (shared `PrismaClient` singleton).
- Created `src/lib/validation/record.ts` (Zod schemas, category labels, URL validation, and `parseFlexibleDateInput` for exact vs approximate dates).

### Milestone 0 — Audit, Documentation, and Plan
- Completed repository audit, version checks, `npm audit` diagnosis, and initial documentation (`AGENTS.md`, `README.md`, `docs/REQUIREMENTS.md`, `docs/ARCHITECTURE.md`, `docs/PROGRESS.md`).

---

## Files Created or Modified (Milestone 1)
- `package.json` & `package-lock.json` (added `zod` and dev dependency `dotenv`)
- `prisma/schema.prisma` (defined models, enums, and indexes)
- `prisma/migrations/20261224043713_init/migration.sql` (initial SQLite migration)
- `src/lib/db.ts` (created PrismaClient singleton)
- `src/lib/validation/record.ts` (created Zod schemas and flexible date helpers)
- `.env` (updated `DATABASE_URL` to `file:../data/govtrack.db` — gitignored)
- `docs/PROGRESS.md` (updated for Milestone 1)

---

## Commands Run & Results
| Command | Result | Notes |
| --- | --- | --- |
| `npm install zod; npm install -D dotenv` | Passed | Installed `zod` and `dotenv`; 4 existing CLI-only `prisma` audit warnings remain |
| `npx prisma validate` | Passed | Schema valid |
| `npx prisma migrate dev --name init` | Passed | Created `data/govtrack.db`, applied `20261224043713_init`, generated Prisma Client `6.19.3` |
| `npx prisma migrate status` | Passed | 1 migration found; database schema is up to date |
| `npx tsc --noEmit` | Passed | 0 errors |
| `npm run lint` | Passed | 0 errors, 1 pre-existing warning (`Plus` unused in `src/app/page.tsx:13`) |
| `npm run build` | Passed | Production build succeeded |
| `git status` | Verified | `data/`, `.env`, and `src/generated/prisma/` are properly excluded by `.gitignore` |

---

## Decisions & Notes
- **Security Audit:** Confirmed that the 4 high-severity `npm audit` findings are in `prisma` CLI's `@prisma/config` transitive dependencies (`deepmerge-ts`, `effect`) and do not affect runtime Next.js execution. Kept Prisma `6.19.3` pinned rather than forcing a breaking v8 upgrade.
- **Exact vs Approximate Dates:** Date fields store both `*Text` (verbatim display/input) and `*Exact` (strict `YYYY-MM-DD` string when exact, `null` otherwise) to prevent timezone shifts and avoid fabricating dates from approximate timelines.
- **Note on Standalone TS Scripts:** `prisma-client` generates extensionless imports in `src/generated/prisma/client.ts` (for bundler resolution). Standalone verification scripts outside Next.js should use `tsx` rather than raw `node` ESM.

---

## Next Milestone & Exact Next Steps
**Milestone 2 — Core Record Operations**
1. Create `src/lib/services/records.ts` and `src/lib/services/history.ts` using Prisma `$transaction`.
2. Implement CRUD, lossless category moves, duplicate detection (`institute` + `post` in active categories) with explicit override, archive/restore, and permanent delete with `ChangeHistory` logging.
3. Add App Router API routes under `src/app/api/records/` and verify persistence across operations.
