-- CreateIndex
CREATE UNIQUE INDEX "OAuth2Identity_provider_userId_key" ON "OAuth2Identity"("provider", "userId");
