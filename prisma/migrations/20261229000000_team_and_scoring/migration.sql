-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "scoringMode" TEXT NOT NULL DEFAULT 'SHARED',
ADD COLUMN     "teamType" TEXT NOT NULL DEFAULT 'SOLO';

-- CreateTable
CREATE TABLE "ProjectMember" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProjectMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectScore" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "message" TEXT,
    "scoredById" TEXT,
    "scoredByName" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectScore_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScoreEntry" (
    "id" TEXT NOT NULL,
    "scoreId" TEXT NOT NULL,
    "studentId" TEXT,
    "part" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "maxPoints" DOUBLE PRECISION NOT NULL,
    "points" DOUBLE PRECISION,
    "comment" TEXT,
    "position" INTEGER NOT NULL,

    CONSTRAINT "ScoreEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProjectMember_studentId_idx" ON "ProjectMember"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectMember_projectId_studentId_key" ON "ProjectMember"("projectId", "studentId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectScore_projectId_key" ON "ProjectScore"("projectId");

-- CreateIndex
CREATE INDEX "ProjectScore_scoredById_idx" ON "ProjectScore"("scoredById");

-- CreateIndex
CREATE INDEX "ScoreEntry_scoreId_idx" ON "ScoreEntry"("scoreId");

-- CreateIndex
CREATE INDEX "ScoreEntry_studentId_idx" ON "ScoreEntry"("studentId");

-- AddForeignKey
ALTER TABLE "ProjectMember" ADD CONSTRAINT "ProjectMember_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectMember" ADD CONSTRAINT "ProjectMember_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectScore" ADD CONSTRAINT "ProjectScore_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectScore" ADD CONSTRAINT "ProjectScore_scoredById_fkey" FOREIGN KEY ("scoredById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoreEntry" ADD CONSTRAINT "ScoreEntry_scoreId_fkey" FOREIGN KEY ("scoreId") REFERENCES "ProjectScore"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoreEntry" ADD CONSTRAINT "ScoreEntry_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Copy the students already listed in Project."teamMembers" (names in a JSON
-- string) into the new table. A name shared by several students is skipped,
-- because it can't be matched safely.
INSERT INTO "ProjectMember" ("id", "projectId", "studentId")
SELECT gen_random_uuid()::text, listed."projectId", s."id"
FROM (
  SELECT DISTINCT p."id" AS "projectId", m.value ->> 'name' AS "name"
  FROM "Project" p
  CROSS JOIN LATERAL jsonb_array_elements(COALESCE(NULLIF(p."teamMembers", ''), '[]')::jsonb) AS m(value)
) listed
JOIN (
  SELECT MIN("id") AS "id", "name"
  FROM "User"
  WHERE "role" = 'STUDENT'
  GROUP BY "name"
  HAVING COUNT(*) = 1
) s ON s."name" = listed."name";

UPDATE "Project"
SET "teamType" = 'TEAM'
WHERE jsonb_array_length(COALESCE(NULLIF("teamMembers", ''), '[]')::jsonb) > 1;
