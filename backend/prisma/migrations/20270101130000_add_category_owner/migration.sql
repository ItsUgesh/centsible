-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "userId" TEXT;

-- CreateIndex
CREATE INDEX "Category_userId_idx" ON "Category"("userId");

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: give each custom category to the first user who used it
UPDATE "Category" c
SET "userId" = o."userId"
FROM (
  SELECT DISTINCT ON ("categoryId") "categoryId", "userId"
  FROM "Transaction"
  WHERE "categoryId" IS NOT NULL
  ORDER BY "categoryId", "createdAt", "id"
) o
WHERE c."id" = o."categoryId" AND c."isDefault" = false;

-- Backfill: give every other user of that category their own copy
DO $$
DECLARE
  r RECORD;
  new_id INTEGER;
BEGIN
  FOR r IN
    SELECT DISTINCT t."userId", c."id", c."name", c."icon", c."color"
    FROM "Transaction" t
    JOIN "Category" c ON c."id" = t."categoryId"
    WHERE c."isDefault" = false AND t."userId" <> c."userId"
  LOOP
    INSERT INTO "Category" ("name", "icon", "color", "isDefault", "userId")
    VALUES (r."name", r."icon", r."color", false, r."userId")
    RETURNING "id" INTO new_id;

    UPDATE "Transaction"
    SET "categoryId" = new_id
    WHERE "userId" = r."userId" AND "categoryId" = r."id";
  END LOOP;
END $$;
