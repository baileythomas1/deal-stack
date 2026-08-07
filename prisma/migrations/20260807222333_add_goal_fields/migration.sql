-- CreateEnum
CREATE TYPE "GoalMetric" AS ENUM ('TOTAL_MONTHLY_CASH_FLOW', 'TOTAL_EQUITY', 'PROPERTY_COUNT');

-- DropIndex
DROP INDEX "goals_portfolioId_idx";

-- AlterTable
ALTER TABLE "goals" ADD COLUMN     "label" TEXT,
ADD COLUMN     "metric" "GoalMetric" NOT NULL,
ADD COLUMN     "targetDate" TIMESTAMP(3),
ADD COLUMN     "targetValue" DECIMAL(14,2) NOT NULL,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "goals_portfolioId_key" ON "goals"("portfolioId");
