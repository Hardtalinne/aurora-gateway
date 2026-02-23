-- AlterTable
ALTER TABLE "RefreshToken"
ADD COLUMN "clientFingerprintHash" TEXT NOT NULL DEFAULT 'legacy-unbound';
