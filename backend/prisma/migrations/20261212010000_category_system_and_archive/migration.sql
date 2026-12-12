-- A category can now be a seeded "system" entry (hideable, never deletable) and
-- can be archived so it disappears from pickers while keeping its history.
ALTER TABLE "Category"
  ADD COLUMN "isSystem" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "isArchived" BOOLEAN NOT NULL DEFAULT false;

-- Everything created by the starter seed so far becomes a system category.
UPDATE "Category"
SET "isSystem" = true
WHERE "name" IN (
  'Salary',
  'Other income',
  'Food & Dining',
  'Transport',
  'Shopping',
  'Bills & Utilities'
);

-- Deleting a category must never silently delete finance rows. The API moves
-- them to a replacement category first; the FK is the last line of defence.
ALTER TABLE "Transaction" DROP CONSTRAINT "Transaction_categoryId_fkey";
ALTER TABLE "Transaction"
  ADD CONSTRAINT "Transaction_categoryId_fkey"
  FOREIGN KEY ("categoryId") REFERENCES "Category"("id")
  ON DELETE NO ACTION ON UPDATE CASCADE;

ALTER TABLE "Budget" DROP CONSTRAINT "Budget_categoryId_fkey";
ALTER TABLE "Budget"
  ADD CONSTRAINT "Budget_categoryId_fkey"
  FOREIGN KEY ("categoryId") REFERENCES "Category"("id")
  ON DELETE NO ACTION ON UPDATE CASCADE;
