-- Object key of the optional receipt image; the image itself lives on disk.
ALTER TABLE "Transaction" ADD COLUMN "receiptKey" TEXT;
