-- CreateEnum
CREATE TYPE "LeaseStatus" AS ENUM ('ACTIVE', 'ENDED');

-- CreateEnum
CREATE TYPE "RentPaymentStatus" AS ENUM ('PAID', 'LATE', 'UNPAID');

-- AlterTable
ALTER TABLE "leases" ADD COLUMN     "depositAmount" DECIMAL(10,2),
ADD COLUMN     "endDate" TIMESTAMP(3),
ADD COLUMN     "lastIncreaseOverrideReason" TEXT,
ADD COLUMN     "lastIncreaseWasAboveGuideline" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastRentIncreaseDate" TIMESTAMP(3),
ADD COLUMN     "paymentStatus" "RentPaymentStatus" NOT NULL DEFAULT 'UNPAID',
ADD COLUMN     "rentAmount" DECIMAL(10,2) NOT NULL,
ADD COLUMN     "rentDueDay" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "startDate" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "status" "LeaseStatus" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "tenants" ADD COLUMN     "email" TEXT,
ADD COLUMN     "name" TEXT NOT NULL,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "units" ADD COLUMN     "bathrooms" DECIMAL(4,1),
ADD COLUMN     "bedrooms" INTEGER,
ADD COLUMN     "label" TEXT NOT NULL,
ADD COLUMN     "sqft" INTEGER,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

