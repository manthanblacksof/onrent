-- Listings store their state: search filters by it (state picker), and full-text search matches it ("Pune, Maharashtra").
ALTER TABLE "Property" ADD COLUMN "state" TEXT;

-- "Delhi NCR" spans three states: move each listing to its real city.
UPDATE "Property" SET "city" = 'Gurugram', "state" = 'Haryana', "locality" = regexp_replace("locality", ',\s*Gurugram$', '')
WHERE "city" = 'Delhi NCR' AND "locality" ~* 'gurugram';
UPDATE "Property" SET "city" = 'Noida', "state" = 'Uttar Pradesh', "locality" = regexp_replace("locality", ',\s*Noida$', '')
WHERE "city" = 'Delhi NCR' AND "locality" ~* 'noida';
UPDATE "Property" SET "city" = 'Delhi', "state" = 'Delhi' WHERE "city" = 'Delhi NCR';

UPDATE "Property" SET "state" = CASE lower("city")
  WHEN 'mumbai' THEN 'Maharashtra'
  WHEN 'pune' THEN 'Maharashtra'
  WHEN 'bengaluru' THEN 'Karnataka'
  WHEN 'hyderabad' THEN 'Telangana'
  WHEN 'chennai' THEN 'Tamil Nadu'
END
WHERE "state" IS NULL;

-- Fails here (rolling back) if a listing's city wasn't mapped above.
ALTER TABLE "Property" ALTER COLUMN "state" SET NOT NULL;

-- Rebuild the search vector with the state added.
DROP INDEX "Property_searchVector_idx";
ALTER TABLE "Property" DROP COLUMN "searchVector";
ALTER TABLE "Property" ADD COLUMN "searchVector" tsvector GENERATED ALWAYS AS (to_tsvector('simple', coalesce("title", '') || ' ' || "locality" || ' ' || "city" || ' ' || "state")) STORED;
CREATE INDEX "Property_searchVector_idx" ON "Property" USING GIN ("searchVector");
