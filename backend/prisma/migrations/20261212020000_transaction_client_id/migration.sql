-- Offline-created rows are replayed by the app. The client-generated id makes
-- the POST idempotent: a retried request finds the row instead of duplicating it.
ALTER TABLE "Transaction" ADD COLUMN "clientId" TEXT;

CREATE UNIQUE INDEX "Transaction_userId_clientId_key"
  ON "Transaction"("userId", "clientId");
