-- Owner or broker: a public label, not a permission (that's "role"). Existing accounts stay brokers until they change it.
CREATE TYPE "AccountType" AS ENUM ('OWNER', 'BROKER');
ALTER TABLE "Profile" ADD COLUMN "accountType" "AccountType" NOT NULL DEFAULT 'BROKER';
