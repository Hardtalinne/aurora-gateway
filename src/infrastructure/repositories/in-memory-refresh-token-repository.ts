import type { RefreshTokenRepository } from '../../application/ports/refresh-token-repository.js';
import type { RefreshToken } from '../../domain/entities/refresh-token.js';

export class InMemoryRefreshTokenRepository implements RefreshTokenRepository {
  private readonly tokensByValue = new Map<string, RefreshToken>();

  public findByToken(token: string): Promise<RefreshToken | null> {
    return Promise.resolve(this.tokensByValue.get(token) ?? null);
  }

  public save(token: RefreshToken): Promise<void> {
    this.tokensByValue.set(token.token, token);

    return Promise.resolve();
  }

  public revokeByToken(token: string): Promise<void> {
    const currentToken = this.tokensByValue.get(token);

    if (!currentToken) {
      return Promise.resolve();
    }

    currentToken.revoke();

    return Promise.resolve();
  }

  public revokeByUserId(userId: string): Promise<void> {
    for (const token of this.tokensByValue.values()) {
      if (token.userId === userId && !token.isRevoked()) {
        token.revoke();
      }
    }

    return Promise.resolve();
  }
}
