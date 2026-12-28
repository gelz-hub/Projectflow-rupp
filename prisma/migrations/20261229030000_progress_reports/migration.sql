-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "reportDueAt" TIMESTAMP(3),
ADD COLUMN     "reportEvery" TEXT;

-- AlterTable
ALTER TABLE "Submission" ADD COLUMN     "blockers" TEXT,
ADD COLUMN     "dueAt" TIMESTAMP(3),
ADD COLUMN     "fileName" TEXT,
ADD COLUMN     "fileUrl" TEXT,
ADD COLUMN     "finished" TEXT,
ADD COLUMN     "next" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Submission_projectId_studentId_dueAt_key" ON "Submission"("projectId", "studentId", "dueAt");

