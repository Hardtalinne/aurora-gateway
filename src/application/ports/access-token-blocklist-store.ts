export interface AccessTokenBlocklistStore {
  revoke(tokenId: string, expiresAtUnixSeconds: number): Promise<void>;
  isRevoked(tokenId: string): Promise<boolean>;
}
