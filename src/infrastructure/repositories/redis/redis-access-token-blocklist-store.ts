import type { AccessTokenBlocklistStore } from '../../../application/ports/access-token-blocklist-store.js';
import type { RedisClient } from './redis-client.js';

export class RedisAccessTokenBlocklistStore implements AccessTokenBlocklistStore {
  private isConnected = false;

  constructor(private readonly redisClient: RedisClient) { }

  private buildKey(tokenId: string): string {
    return `revoked-access-token:${tokenId}`;
  }

  private async getClient(): Promise<RedisClient> {
    if (!this.isConnected) {
      await this.redisClient.connect();
      this.isConnected = true;
    }

    return this.redisClient;
  }

  public async revoke(tokenId: string, expiresAtUnixSeconds: number): Promise<void> {
    const client = await this.getClient();
    const ttlInSeconds = Math.max(1, expiresAtUnixSeconds - Math.floor(Date.now() / 1000));

    await client.set(this.buildKey(tokenId), '1', {
      EX: ttlInSeconds,
    });
  }

  public async isRevoked(tokenId: string): Promise<boolean> {
    const client = await this.getClient();
    const value = await client.get(this.buildKey(tokenId));

    return value !== null;
  }
}
