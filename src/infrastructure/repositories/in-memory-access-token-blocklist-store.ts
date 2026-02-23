import type { AccessTokenBlocklistStore } from '../../application/ports/access-token-blocklist-store.js';

export class InMemoryAccessTokenBlocklistStore implements AccessTokenBlocklistStore {
  private readonly revokedTokens = new Map<string, number>();

  public revoke(tokenId: string, expiresAtUnixSeconds: number): Promise<void> {
    this.revokedTokens.set(tokenId, expiresAtUnixSeconds);

    return Promise.resolve();
  }

  public isRevoked(tokenId: string): Promise<boolean> {
    const expiresAt = this.revokedTokens.get(tokenId);

    if (!expiresAt) {
      return Promise.resolve(false);
    }

    const now = Math.floor(Date.now() / 1000);

    if (expiresAt <= now) {
      this.revokedTokens.delete(tokenId);
      return Promise.resolve(false);
    }

    return Promise.resolve(true);
  }
}
