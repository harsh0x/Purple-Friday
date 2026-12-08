-- Migration: Notification audience scoping, Order tracking fields, OrderEvent visibility, CustomerEvent, MessageLog
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "courierName" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "trackingUrl" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "expectedDelivery" TIMESTAMP(3);

ALTER TABLE "OrderEvent" ADD COLUMN IF NOT EXISTS "visible" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "audience" TEXT NOT NULL DEFAULT 'ADMIN';
ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "userId" TEXT;
ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "category" TEXT;
ALTER TABLE "Notification" ADD COLUMN IF NOT EXISTS "orderNumber" TEXT;

-- Backfill existing Notification rows: admin roles or admin emails -> ADMIN; customer UUIDs/emails -> CUSTOMER
UPDATE "Notification"
SET "audience" = CASE
  WHEN "userOrRole" LIKE 'role:CUSTOMER%' THEN 'CUSTOMER'
  WHEN "userOrRole" LIKE 'role:%' THEN 'ADMIN'
  WHEN LOWER("userOrRole") LIKE 'admin@%' THEN 'ADMIN'
  WHEN "title" ILIKE '%New Order Received%' OR "title" ILIKE '%Customer Cancelled%' OR "title" ILIKE '%Problem Reported%' OR "title" ILIKE '%Customer Profile Updated%' THEN 'ADMIN'
  ELSE 'CUSTOMER'
END,
"userId" = CASE
  WHEN "userOrRole" NOT LIKE 'role:%' AND "userOrRole" NOT LIKE '%@%' THEN "userOrRole"
  ELSE "userId"
END;

CREATE INDEX IF NOT EXISTS "Notification_audience_userId_idx" ON "Notification"("audience", "userId");
CREATE INDEX IF NOT EXISTS "Notification_audience_idx" ON "Notification"("audience");
CREATE INDEX IF NOT EXISTS "Notification_userId_idx" ON "Notification"("userId");

CREATE TABLE IF NOT EXISTS "CustomerEvent" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CustomerEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CustomerEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "CustomerEvent_userId_createdAt_idx" ON "CustomerEvent"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "CustomerEvent_type_idx" ON "CustomerEvent"("type");

CREATE TABLE IF NOT EXISTS "MessageLog" (
  "id" TEXT NOT NULL,
  "userId" TEXT,
  "orderId" TEXT,
  "orderNumber" TEXT,
  "adminId" TEXT NOT NULL,
  "template" TEXT NOT NULL,
  "subject" TEXT,
  "body" TEXT NOT NULL,
  "channels" TEXT[],
  "status" TEXT NOT NULL DEFAULT 'SENT',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MessageLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "MessageLog_userId_createdAt_idx" ON "MessageLog"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "MessageLog_orderId_createdAt_idx" ON "MessageLog"("orderId", "createdAt");
CREATE INDEX IF NOT EXISTS "MessageLog_orderNumber_idx" ON "MessageLog"("orderNumber");
