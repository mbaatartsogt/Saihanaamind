-- AlterEnum
ALTER TYPE "PaymentStatus" ADD VALUE 'REFUNDED';

-- AlterEnum
ALTER TYPE "PaymentEventType" ADD VALUE 'ORDER_STATUS_CHANGED';
ALTER TYPE "PaymentEventType" ADD VALUE 'REFUNDED';

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN "refundedAt" TIMESTAMP(3);
