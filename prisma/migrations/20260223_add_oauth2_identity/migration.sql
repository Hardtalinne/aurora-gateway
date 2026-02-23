-- CreateTable
CREATE TABLE "OAuth2Identity" (
  "id" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "providerUserId" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "OAuth2Identity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OAuth2Identity_provider_providerUserId_key" ON "OAuth2Identity"("provider", "providerUserId");
CREATE INDEX "OAuth2Identity_userId_idx" ON "OAuth2Identity"("userId");
CREATE INDEX "OAuth2Identity_provider_email_idx" ON "OAuth2Identity"("provider", "email");

-- AddForeignKey
ALTER TABLE "OAuth2Identity"
ADD CONSTRAINT "OAuth2Identity_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
