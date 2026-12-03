-- Listings go live on submit: no admin review queue any more.
ALTER TABLE "Property" ALTER COLUMN "status" SET DEFAULT 'ACTIVE';
UPDATE "Property" SET "status" = 'ACTIVE' WHERE "status" = 'PENDING';
UPDATE "Property" SET "status" = 'INACTIVE', "rejectionReason" = NULL WHERE "status" = 'REJECTED'; -- hidden; the broker can fix and show it

CREATE TABLE "BrokerReview" (
    "id" TEXT NOT NULL,
    "brokerId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "rating" INTEGER NOT NULL CHECK ("rating" BETWEEN 1 AND 5),
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BrokerReview_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "BrokerReview_brokerId_createdAt_idx" ON "BrokerReview"("brokerId", "createdAt");
ALTER TABLE "BrokerReview" ADD CONSTRAINT "BrokerReview_brokerId_fkey" FOREIGN KEY ("brokerId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
