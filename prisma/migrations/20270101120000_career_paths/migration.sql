-- CreateTable
CREATE TABLE "CareerPath" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "area" TEXT NOT NULL,
    "entryRole" TEXT NOT NULL DEFAULT 'MENTEE',
    "targetOutcome" TEXT NOT NULL DEFAULT '',
    "sbVacancyIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sbDepartments" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sbJobTitleKeywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "estimatedWeeks" INTEGER NOT NULL DEFAULT 12,
    "published" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CareerPath_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareerStage" (
    "id" TEXT NOT NULL,
    "careerPathId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "stageType" TEXT NOT NULL DEFAULT 'FORMATION',
    "estimatedWeeks" INTEGER NOT NULL DEFAULT 3,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CareerStage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareerStageCourse" (
    "id" TEXT NOT NULL,
    "stageId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CareerStageCourse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareerActivity" (
    "id" TEXT NOT NULL,
    "stageId" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "deliverable" TEXT,
    "activityType" TEXT NOT NULL DEFAULT 'INTERNAL_TASK',
    "externalRef" TEXT,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CareerActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserCareerEnrollment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "careerPathId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "source" TEXT NOT NULL DEFAULT 'MANUAL',
    "sbApplicationId" TEXT,
    "sbProfileId" TEXT,
    "assignedBy" TEXT,
    "enrolledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserCareerEnrollment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CareerActivityCompletion" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "evidenceUrl" TEXT,
    "notes" TEXT,
    "verifiedBy" TEXT,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CareerActivityCompletion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CareerPath_slug_key" ON "CareerPath"("slug");
CREATE INDEX "CareerPath_published_order_idx" ON "CareerPath"("published", "order");
CREATE INDEX "CareerPath_area_idx" ON "CareerPath"("area");
CREATE INDEX "CareerStage_careerPathId_order_idx" ON "CareerStage"("careerPathId", "order");
CREATE UNIQUE INDEX "CareerStageCourse_stageId_courseId_key" ON "CareerStageCourse"("stageId", "courseId");
CREATE INDEX "CareerStageCourse_courseId_idx" ON "CareerStageCourse"("courseId");
CREATE INDEX "CareerActivity_stageId_order_idx" ON "CareerActivity"("stageId", "order");
CREATE UNIQUE INDEX "UserCareerEnrollment_userId_careerPathId_key" ON "UserCareerEnrollment"("userId", "careerPathId");
CREATE INDEX "UserCareerEnrollment_careerPathId_status_idx" ON "UserCareerEnrollment"("careerPathId", "status");
CREATE INDEX "UserCareerEnrollment_userId_status_idx" ON "UserCareerEnrollment"("userId", "status");
CREATE UNIQUE INDEX "CareerActivityCompletion_userId_activityId_key" ON "CareerActivityCompletion"("userId", "activityId");
CREATE INDEX "CareerActivityCompletion_activityId_status_idx" ON "CareerActivityCompletion"("activityId", "status");

-- AddForeignKey
ALTER TABLE "CareerStage" ADD CONSTRAINT "CareerStage_careerPathId_fkey" FOREIGN KEY ("careerPathId") REFERENCES "CareerPath"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CareerStageCourse" ADD CONSTRAINT "CareerStageCourse_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "CareerStage"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CareerStageCourse" ADD CONSTRAINT "CareerStageCourse_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CareerActivity" ADD CONSTRAINT "CareerActivity_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "CareerStage"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserCareerEnrollment" ADD CONSTRAINT "UserCareerEnrollment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserCareerEnrollment" ADD CONSTRAINT "UserCareerEnrollment_careerPathId_fkey" FOREIGN KEY ("careerPathId") REFERENCES "CareerPath"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CareerActivityCompletion" ADD CONSTRAINT "CareerActivityCompletion_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CareerActivityCompletion" ADD CONSTRAINT "CareerActivityCompletion_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "CareerActivity"("id") ON DELETE CASCADE ON UPDATE CASCADE;
