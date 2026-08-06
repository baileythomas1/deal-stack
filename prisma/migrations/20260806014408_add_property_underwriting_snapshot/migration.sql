-- AlterTable
ALTER TABLE "properties" ADD COLUMN     "underwrittenGrossAnnualRent" DECIMAL(14,2),
ADD COLUMN     "underwrittenOperatingExpensesTotal" DECIMAL(14,2),
ADD COLUMN     "underwrittenOtherAnnualIncome" DECIMAL(14,2),
ADD COLUMN     "underwrittenVacancyRate" DECIMAL(5,4);

