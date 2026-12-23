# GovTrack — Software Requirements Specification

## 1. Overview

**GovTrack** is a local-first personal recruitment and government-exam tracking application built with Next.js (App Router), TypeScript, Tailwind CSS, Prisma ORM (v6), SQLite, and ExcelJS.

It runs locally on the user's Windows machine without requiring cloud hosting, remote databases, user authentication, a separate Express backend, or internet access for normal record management.

**Source of Truth:**
- **SQLite** is the single authoritative database.
- **Excel (`Recruitment_Tracker.xlsx`)** is a generated, synchronized representation and export mechanism, not the primary database.

---

## 2. Recruitment Categories and Fields

The application supports **six active recruitment categories** plus **Archive** and **Change History**.

### A. Notification To Come
- Institute
- Post
- Pay Level
- Notification Number
- Expected Date

### B. Rejected Posts
- Institute
- Post/Exam
- Notification Number
- Pay Level
- Vacancies
- Fees
- Start Date
- Closing Date
- Syllabus
- Rejection Reason

### C. To Apply
- Institute
- Post/Exam
- Notification Number
- Pay Level
- Vacancies
- Fees
- Start Date
- Closing Date
- Syllabus

### D. Upcoming Exam
- Institute
- Post/Exam
- Pay Level
- Vacancies
- Exam Date
- Syllabus
- Duration
- Notification Number

### E. Waiting for Results
- Institute
- Post/Exam
- Pay Level
- Notification Number
- Expected Timeline
- Next Stage After Result

### F. Declared Results
- Institute
- Post/Exam
- Pay Level
- Result Date
- Result

### Common / Additional Fields
- Stable record ID
- Official Notification URL
- Application URL
- Notes
- Created timestamp
- Last-updated timestamp
- Archive metadata (archived flag, archive date, original category)

---

## 3. Data Rules & Validation

1. **Unified Data Model:** Use a unified recruitment record model with category-specific validation and presentation. Do not duplicate fields across separate category tables.
2. **Lossless Category Movement:** Moving a record between categories must preserve all stored fields, including fields not displayed in the destination category.
3. **Pay Level:** Free text with autocomplete/suggestions from previously entered values (not a rigid enum).
4. **Fees:** Free text (supports amounts, category-wise breakdowns, or exemptions).
5. **Syllabus:** Multiline text.
6. **Dates & Timelines:** Must support exact dates (`YYYY-MM-DD`), approximate timelines (e.g., `"Q2 2026"`, `"May 2026"`), and unknown dates. Never fabricate exact dates from approximate information. Store and format exact dates carefully to avoid timezone-related date shifts.
7. **Notification Numbers:** Preserve exact formatting as supplied (e.g., `HRM/MT/M/2026-27/05`).
8. **Optional Fields:** Allow optional fields to remain empty when unavailable.
9. **Dual Validation:** Validate inputs on both the client UI and server-side handlers/actions.

---

## 4. Functional Requirements

### 4.1 Record Management (CRUD)
- Create new records in any active category.
- View full record details (including fields from previous categories if moved).
- Edit existing records.
- Move records between categories without data loss.
- Search across records (institute, post, notification number, notes, etc.).
- Sort and filter lists within categories.

### 4.2 Duplicate Detection
- Warn the user when a record with the same **Institute** and **Post/Exam** already exists in an active category.
- Do not block legitimate records automatically; allow the user to review the warning and explicitly confirm creation/update.

### 4.3 Archive & Permanent Deletion
- Archive records instead of deleting by default; record `archivedAt` and `originalCategory`.
- Restore archived records back to their original (or chosen) category.
- Permanent deletion must only occur through an explicit, clearly labelled destructive action with confirmation.
- Moving a record between categories must never permanently delete it.

### 4.4 Change History
- Maintain an indefinite, append-only audit log for record operations: `CREATE`, `UPDATE`, `CATEGORY_CHANGE`, `ARCHIVE`, `RESTORE`, `DELETE`.
- Record timestamp, affected record ID, operation type, and a human-readable summary of changes.

---

## 5. UI & Dashboard Requirements

- **Visual Identity:** Preserve the existing pastel pink outer background (`#f1c5c2`), cream workspace (`#fcfaf7`), pastel cards, left-side icon navigation, and global square corners (`* { border-radius: 0 !important; }`).
- **Dashboard Summaries:** Real database-backed counts for total tracked records, applications to apply, upcoming exams, notifications expected soon, recently updated records, and closing-soon deadlines.
- **Deadline Indicators (exact closing dates only):**
  - **Red:** Overdue or closing today.
  - **Amber:** Closing within the next 7 days.
  - **Neutral:** Later deadlines or unknown/approximate dates.
- **Category Pages:** Clear title, record count, search, sorting/filtering, table/list view, add-record button, and empty states.
- **Interactions:** Row click opens detail view; three-dot menu provides Edit, Move Category, Archive, Delete; grouped form sections; confirmation for destructive actions; clear validation and error messages. No decorative/non-functional controls.

---

## 6. Excel Workbook Integration

- **Filename:** `Recruitment_Tracker.xlsx` (stored outside `public/`).
- **8 Worksheets:** `Notification To Come`, `Rejected Posts`, `To Apply`, `Upcoming Exam`, `Waiting for Results`, `Declared Results`, `Archive`, `Change History`.
- **Formatting:** Clear headers, appropriate column widths, frozen header rows, auto-filters, Excel date cells for exact dates, clickable hyperlinks for valid URLs, multiline text wrapping, safe escaping of user values.
- **Synchronization:**
  - Manual export trigger + automatic sync after successful database mutations.
  - A workbook write failure (e.g., file open/locked in Excel) must **never** roll back or corrupt a successful SQLite transaction.
  - Track pending sync state, inform the user, prevent concurrent writes, use atomic temp-file replacement, retain a recoverable previous version, and provide a manual retry mechanism.

---

## 7. Backup & Recovery

- **Schedule:** Weekly backups on **Friday**.
- **Missed-Backup Check:** Since a local Next.js app cannot run while closed without an external OS scheduler, check for a missed Friday backup on application startup.
- **Retention:** Keep the latest **30** weekly backups with timestamped filenames.
- **Safety:** Avoid duplicate backups for the same weekly period, verify backup integrity where practical, never overwrite the only valid backup, store outside `public/` and separate from temp files, and document restoration steps.

---

## 8. Initial Seed Data & Safety

- Support idempotent import of the known initial recruitment records without fabricating missing fields (e.g., preserve `"12-Jan-26"` for OICL AO IT Officer as-is).
- Never repeatedly reinsert seed records on startup or overwrite existing user data.
