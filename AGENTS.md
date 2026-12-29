<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

---

# GovTrack — Agent Instructions

## 1. Read First Before Making Changes
Before editing code, always read:
- `AGENTS.md` (this file)
- `docs/REQUIREMENTS.md`
- `docs/ARCHITECTURE.md`
- `docs/PROGRESS.md`

Also read relevant Next.js 16 guides in `node_modules/next/dist/docs/` before writing App Router or server code.

## 2. Project Purpose & Stack
**GovTrack** is a private, single-user, local-only personal government recruitment & exam tracker (no auth or multi-user security features required).
- **Stack:** Next.js `16.5.3` (App Router), React `19.3.1`, TypeScript `5.9.3`, Tailwind CSS `4.3.3`, Prisma `6.19.3`, SQLite.
- **Design Identity:** Pastel pink outer background (`#f1c5c2`), cream workspace (`#fcfaf7`), pastel cards, left icon sidebar, and global square corners (`* { border-radius: 0 !important; }` in `src/app/globals.css`). Preserve this design.

## 3. Architectural & Data Safety Rules
1. **SQLite is authoritative.** Excel (`Recruitment_Tracker.xlsx`) is a generated output; never roll back a DB transaction if Excel sync fails.
2. **Store private data outside `public/`.** SQLite DB (`data/`), backups (`backups/`), and workbooks must never be placed in `public/` or exposed to the browser.
3. **Never silently discard user data.** No destructive Prisma resets on live data, no lossy category moves, no auto-overwriting user records during seed/migration.
4. **Validate on client and server.** Use TypeScript strictly (avoid `any`) and validate untrusted inputs on the server.
5. **Preserve existing comments/docstrings** unrelated to your changes.

## 4. Git & Milestone Workflow
- **Do NOT run `git commit`, `git push`, or `git remote add`**, and do not modify Git remotes. The user manages Git manually.
- **Never commit** `.env`, `*.db`, `*.sqlite*`, `data/`, `backups/`, `Recruitment_Tracker*.xlsx`, or `src/generated/prisma/`.
- Implement **one milestone at a time**, run verification commands, update `docs/PROGRESS.md`, provide a suggested commit message, and wait for user approval before starting the next milestone.

## 5. Verification Commands
- Type check: `npx tsc --noEmit`
- Lint: `npm run lint`
- Production build: `npm run build`
- Prisma schema check: `npx prisma validate`
