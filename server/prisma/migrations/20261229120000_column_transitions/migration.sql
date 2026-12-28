-- AlterTable
ALTER TABLE "Column" ADD COLUMN     "x" DOUBLE PRECISION,
ADD COLUMN     "y" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "ColumnTransition" (
    "id" SERIAL NOT NULL,
    "projectId" INTEGER NOT NULL,
    "fromId" INTEGER NOT NULL,
    "toId" INTEGER NOT NULL,
    "label" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ColumnTransition_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ColumnTransition_projectId_idx" ON "ColumnTransition"("projectId");

-- CreateIndex
CREATE INDEX "ColumnTransition_toId_idx" ON "ColumnTransition"("toId");

-- CreateIndex
CREATE UNIQUE INDEX "ColumnTransition_fromId_toId_key" ON "ColumnTransition"("fromId", "toId");

-- AddForeignKey
ALTER TABLE "ColumnTransition" ADD CONSTRAINT "ColumnTransition_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ColumnTransition" ADD CONSTRAINT "ColumnTransition_fromId_fkey" FOREIGN KEY ("fromId") REFERENCES "Column"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ColumnTransition" ADD CONSTRAINT "ColumnTransition_toId_fkey" FOREIGN KEY ("toId") REFERENCES "Column"("id") ON DELETE CASCADE ON UPDATE CASCADE;

