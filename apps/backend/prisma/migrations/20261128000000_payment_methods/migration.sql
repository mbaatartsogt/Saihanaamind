-- AlterEnum
ALTER TYPE "PaymentEventType" ADD VALUE 'MANUAL_CONFIRMED';
ALTER TYPE "PaymentEventType" ADD VALUE 'METHOD_CHANGED';

-- AlterTable
ALTER TABLE "Order" ADD COLUMN "paymentMethod" TEXT NOT NULL DEFAULT 'QPAY';

-- AlterTable
ALTER TABLE "Payment" ALTER COLUMN "qrText" DROP NOT NULL,
ADD COLUMN "redirectUrl" TEXT,
ADD COLUMN "providerData" JSONB;

-- DropIndex
DROP INDEX "Payment_invoiceId_key";

-- CreateIndex
CREATE UNIQUE INDEX "Payment_provider_invoiceId_key" ON "Payment"("provider", "invoiceId");
