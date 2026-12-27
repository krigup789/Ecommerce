-- Additive, non-destructive migration for order return requests, refund confirmation, and cancellation metadata.
-- Preserves all existing customer accounts, products, orders, order items, and payment records.

-- CreateEnum
CREATE TYPE "ReturnStatus" AS ENUM (
  'RETURN_REQUESTED',
  'RETURN_APPROVED',
  'RETURN_REJECTED',
  'RETURN_PICKUP_SCHEDULED',
  'RETURNED',
  'REFUND_PENDING',
  'REFUNDED'
);

-- CreateEnum
CREATE TYPE "CancelledBy" AS ENUM ('CUSTOMER', 'ADMIN');

-- AlterTable
ALTER TABLE "orders"
  ADD COLUMN "cancelled_at" TIMESTAMP(3),
  ADD COLUMN "cancellation_reason" TEXT,
  ADD COLUMN "cancelled_by" "CancelledBy",
  ADD COLUMN "return_status" "ReturnStatus",
  ADD COLUMN "return_reason" TEXT,
  ADD COLUMN "return_requested_at" TIMESTAMP(3),
  ADD COLUMN "return_resolved_at" TIMESTAMP(3),
  ADD COLUMN "return_admin_notes" TEXT,
  ADD COLUMN "refund_confirmed_at" TIMESTAMP(3),
  ADD COLUMN "refund_reference" TEXT,
  ADD COLUMN "refund_confirmed_by_admin_id" UUID;

-- CreateIndex
CREATE INDEX "orders_return_status_idx" ON "orders"("return_status");

-- CreateIndex
CREATE INDEX "orders_cancelled_at_idx" ON "orders"("cancelled_at");
