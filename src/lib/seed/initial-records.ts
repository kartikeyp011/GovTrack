import { ChangeOperation, RecordCategory } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { formatRecordLabel, logChange } from "@/lib/services/history";
import { parseFlexibleDateInput } from "@/lib/validation/record";

export interface SeedRecordDef {
  category: RecordCategory;
  institute: string;
  post: string;
  notificationNumber?: string;
  fees?: string;
  closingDate?: string;
  result?: string;
  rejectionReason?: string;
  notes?: string;
}

export const INITIAL_RECRUITMENT_RECORDS: SeedRecordDef[] = [
  // A. Notification To Come
  {
    category: RecordCategory.NOTIFICATION_TO_COME,
    institute: "CPWD",
    post: "Supervisor, Accounts",
  },

  // C. To Apply
  {
    category: RecordCategory.TO_APPLY,
    institute: "RBI",
    post: "Grade A Officer",
  },
  {
    category: RecordCategory.TO_APPLY,
    institute: "Indian Coast Guard",
    post: "Assistant Commandant",
  },
  {
    category: RecordCategory.TO_APPLY,
    institute: "BHEL",
    post: "Engineer Trainee",
  },
  {
    category: RecordCategory.TO_APPLY,
    institute: "Uttarakhand Police",
    post: "SI",
  },
  {
    category: RecordCategory.TO_APPLY,
    institute: "MeitY",
    post: "Scientist B",
  },
  {
    category: RecordCategory.TO_APPLY,
    institute: "UP",
    post: "SI",
  },
  {
    category: RecordCategory.TO_APPLY,
    institute: "BPSC",
    post: "Assistant Controller (Weights & Measures)",
  },
  {
    category: RecordCategory.TO_APPLY,
    institute: "BARC",
    post: "Scientific Officer",
  },
  {
    category: RecordCategory.TO_APPLY,
    institute: "Bihar BTSC",
    post: "IT Officer",
    notes: "Notification to come",
  },
  {
    category: RecordCategory.TO_APPLY,
    institute: "OICL",
    post: "AO IT Officer",
    closingDate: "12-Jan-26",
    notes: "Earlier recorded date: 12-Jan-26 (preserved verbatim)",
  },

  // D. Upcoming Exam
  {
    category: RecordCategory.UPCOMING_EXAM,
    institute: "EXIM",
    post: "MT",
    notificationNumber: "HRM/MT/M/2026-27/05",
  },
  {
    category: RecordCategory.UPCOMING_EXAM,
    institute: "Indigo",
    post: "Airport Operations",
  },
  {
    category: RecordCategory.UPCOMING_EXAM,
    institute: "RRB",
    post: "NTPC Graduate",
  },
  {
    category: RecordCategory.UPCOMING_EXAM,
    institute: "CWC",
    post: "Junior Executive",
  },
  {
    category: RecordCategory.UPCOMING_EXAM,
    institute: "AFCAT",
    post: "Group A Officer",
  },
  {
    category: RecordCategory.UPCOMING_EXAM,
    institute: "GATE",
    post: "GATE",
  },
  {
    category: RecordCategory.UPCOMING_EXAM,
    institute: "ICAR",
    post: "Technical Assistant 3/4",
  },
  {
    category: RecordCategory.UPCOMING_EXAM,
    institute: "UPSC",
    post: "CDS",
  },
  {
    category: RecordCategory.UPCOMING_EXAM,
    institute: "IT RIS",
    post: "Project Assistant",
  },
  {
    category: RecordCategory.UPCOMING_EXAM,
    institute: "RMLIMS",
    post: "Programmer",
  },

  // E. Waiting for Results
  {
    category: RecordCategory.WAITING_FOR_RESULTS,
    institute: "Indian Army",
    post: "TGC-145",
  },
  {
    category: RecordCategory.WAITING_FOR_RESULTS,
    institute: "NIC",
    post: "Technical Assistant",
  },
  {
    category: RecordCategory.WAITING_FOR_RESULTS,
    institute: "C-DOT",
    post: "Young Professional",
  },
  {
    category: RecordCategory.WAITING_FOR_RESULTS,
    institute: "IMD",
    post: "Scientific Assistant",
  },
  {
    category: RecordCategory.WAITING_FOR_RESULTS,
    institute: "SSC",
    post: "CPO SI",
  },
  {
    category: RecordCategory.WAITING_FOR_RESULTS,
    institute: "NCRTC",
    post: "Supervisor IT",
  },
  {
    category: RecordCategory.WAITING_FOR_RESULTS,
    institute: "BEL Kochi",
    post: "Deputy Engineer",
  },
  {
    category: RecordCategory.WAITING_FOR_RESULTS,
    institute: "NTA",
    post: "Office Assistant",
  },
  {
    category: RecordCategory.WAITING_FOR_RESULTS,
    institute: "UPSC",
    post: "Assistant Commissioner",
  },

  // F. Declared Results
  {
    category: RecordCategory.DECLARED_RESULTS,
    institute: "IBPS",
    post: "SO IT 2026",
    result: "Missed by two marks in reasoning",
  },
  {
    category: RecordCategory.DECLARED_RESULTS,
    institute: "IOCL",
    post: "Officer 2026",
    result: "30 marks overall gap; main in CSE",
  },
  {
    category: RecordCategory.DECLARED_RESULTS,
    institute: "SSC",
    post: "CGL",
    result: "GS cutoff not cleared",
  },
  {
    category: RecordCategory.DECLARED_RESULTS,
    institute: "NICL",
    post: "Administrative Officer Prelims 2026",
    result: "Name not found in merit list",
  },

  // B. Rejected Posts
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "NTPC",
    post: "Non Graduate",
    rejectionReason: "Low pay; already applied for graduate posts",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "Supreme Court",
    post: "Supreme Court posts",
    rejectionReason: "Experience, shorthand, or law-paper requirements",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "NHRSC",
    post: "Consultant / Junior Consultant",
    rejectionReason: "Degree mismatch",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "National Statistics Office",
    post: "Consultant",
    rejectionReason: "Two years' experience required",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "RailTel",
    post: "Consultant",
    rejectionReason: "Three years' experience required",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "MECL",
    post: "Non Executive",
    rejectionReason: "No matching post",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "NCLAT",
    post: "NCLAT",
    rejectionReason: "Deputation",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "Ordinance Factory",
    post: "AI Expert",
    rejectionReason: "Experience required",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "Supreme Court",
    post: "Junior Court Assistant",
    rejectionReason: "Law in paper",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "UPSSSC",
    post: "Computer Operator",
    rejectionReason: "Experience required",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "CPRI",
    post: "Recruitment",
    rejectionReason: "Not eligible",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "NIEPVD",
    post: "Software & Website Developer",
    rejectionReason: "Contractual; experience required",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "National Sugar Institute",
    post: "JTO",
    rejectionReason: "Qualification mismatch",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "UPSC",
    post: "Assistant Editor",
    rejectionReason: "Qualification mismatch",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "IGNOU",
    post: "Advertisement 69",
    rejectionReason: "Experience required",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "UPSC",
    post: "ESE 2027",
    rejectionReason: "Degree mismatch",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "BHU",
    post: "Computer Operator",
    rejectionReason: "Degree mismatch",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "SCL",
    post: "Junior Personal Assistant",
    rejectionReason: "Shorthand",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "CSPTCL",
    post: "Programmer / Assistant Engineer",
    rejectionReason: "Test centre only in Chhattisgarh",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "RRB",
    post: "SSE",
    rejectionReason: "Degree mismatch",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "BECIL",
    post: "Project Assistant",
    rejectionReason: "Contractual / minimum-wage pay",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "NMRC",
    post: "NMRC",
    rejectionReason: "Not eligible",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "MANIT Bhopal",
    post: "Technical Assistant",
    fees: "₹2,000 per post",
    rejectionReason: "₹2,000 per post",
  },
  {
    category: RecordCategory.REJECTED_POSTS,
    institute: "IPA",
    post: "IT Assistant Director",
    rejectionReason: "Contract-based",
  },
];

export interface SeedImportResult {
  inserted: number;
  skipped: number;
  totalCatalog: number;
}

/**
 * Idempotently imports initial recruitment records into SQLite.
 * Never overwrites or deletes existing records (active or archived).
 */
export async function importInitialRecords(): Promise<SeedImportResult> {
  const existing = await prisma.recruitmentRecord.findMany({
    select: { institute: true, post: true },
  });

  const existingKeys = new Set(
    existing.map(
      (r) => `${r.institute.trim().toLowerCase()}::${r.post.trim().toLowerCase()}`
    )
  );

  let inserted = 0;
  let skipped = 0;

  await prisma.$transaction(async (tx) => {
    for (const item of INITIAL_RECRUITMENT_RECORDS) {
      const key = `${item.institute.trim().toLowerCase()}::${item.post
        .trim()
        .toLowerCase()}`;

      if (existingKeys.has(key)) {
        skipped += 1;
        continue;
      }

      const closing = parseFlexibleDateInput(item.closingDate);

      const created = await tx.recruitmentRecord.create({
        data: {
          category: item.category,
          institute: item.institute,
          post: item.post,
          notificationNumber: item.notificationNumber ?? null,
          fees: item.fees ?? null,
          closingDateText: closing.text,
          closingDateExact: closing.exact,
          result: item.result ?? null,
          rejectionReason: item.rejectionReason ?? null,
          notes: item.notes ?? null,
          isSeedData: true,
        },
      });

      await logChange(tx, {
        recordId: created.id,
        recordLabel: formatRecordLabel(created.institute, created.post),
        operation: ChangeOperation.CREATE,
        summary: "Imported initial recruitment record",
      });

      existingKeys.add(key);
      inserted += 1;
    }

    await tx.appState.upsert({
      where: { id: "singleton" },
      create: {
        id: "singleton",
        seedCompletedAt: new Date(),
      },
      update: {
        seedCompletedAt: new Date(),
      },
    });
  });

  return {
    inserted,
    skipped,
    totalCatalog: INITIAL_RECRUITMENT_RECORDS.length,
  };
}

export async function getSeedStatus() {
  const [state, seedCount] = await Promise.all([
    prisma.appState.findUnique({ where: { id: "singleton" } }),
    prisma.recruitmentRecord.count({ where: { isSeedData: true } }),
  ]);

  return {
    seedCompletedAt: state?.seedCompletedAt?.toISOString() ?? null,
    seedRecordCount: seedCount,
    totalCatalog: INITIAL_RECRUITMENT_RECORDS.length,
  };
}
