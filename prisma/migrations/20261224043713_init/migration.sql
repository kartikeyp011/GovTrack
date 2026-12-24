-- CreateTable
CREATE TABLE "RecruitmentRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "category" TEXT NOT NULL,
    "institute" TEXT NOT NULL,
    "post" TEXT NOT NULL,
    "notificationNumber" TEXT,
    "payLevel" TEXT,
    "vacancies" TEXT,
    "fees" TEXT,
    "expectedDateText" TEXT,
    "expectedDateExact" TEXT,
    "startDateText" TEXT,
    "startDateExact" TEXT,
    "closingDateText" TEXT,
    "closingDateExact" TEXT,
    "examDateText" TEXT,
    "examDateExact" TEXT,
    "resultDateText" TEXT,
    "resultDateExact" TEXT,
    "duration" TEXT,
    "syllabus" TEXT,
    "rejectionReason" TEXT,
    "nextStage" TEXT,
    "result" TEXT,
    "notificationUrl" TEXT,
    "applicationUrl" TEXT,
    "notes" TEXT,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "archivedAt" DATETIME,
    "originalCategory" TEXT,
    "isSeedData" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ChangeHistory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "recordId" TEXT NOT NULL,
    "recordLabel" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "changesJson" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "AppState" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'singleton',
    "excelPendingSync" BOOLEAN NOT NULL DEFAULT false,
    "excelLastSyncedAt" DATETIME,
    "excelLastError" TEXT,
    "lastBackupPeriod" TEXT,
    "lastBackupAt" DATETIME,
    "lastBackupError" TEXT,
    "seedCompletedAt" DATETIME,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "RecruitmentRecord_category_isArchived_idx" ON "RecruitmentRecord"("category", "isArchived");

-- CreateIndex
CREATE INDEX "RecruitmentRecord_institute_post_idx" ON "RecruitmentRecord"("institute", "post");

-- CreateIndex
CREATE INDEX "RecruitmentRecord_closingDateExact_idx" ON "RecruitmentRecord"("closingDateExact");

-- CreateIndex
CREATE INDEX "RecruitmentRecord_updatedAt_idx" ON "RecruitmentRecord"("updatedAt");

-- CreateIndex
CREATE INDEX "ChangeHistory_recordId_idx" ON "ChangeHistory"("recordId");

-- CreateIndex
CREATE INDEX "ChangeHistory_createdAt_idx" ON "ChangeHistory"("createdAt");
