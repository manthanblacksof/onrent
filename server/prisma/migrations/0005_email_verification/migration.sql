-- Broker email verification by OTP. Admins are trusted already.
ALTER TABLE "Profile" ADD COLUMN "emailVerified" BOOLEAN NOT NULL DEFAULT false;
UPDATE "Profile" SET "emailVerified" = true WHERE "role" = 'ADMIN';

CREATE TABLE "EmailOtp" (
    "profileId" UUID NOT NULL,
    "codeHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EmailOtp_pkey" PRIMARY KEY ("profileId")
);
ALTER TABLE "EmailOtp" ADD CONSTRAINT "EmailOtp_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
