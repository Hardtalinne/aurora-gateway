import { ApplicationError } from '../errors/application-error.js';
import type { AccessTokenBlocklistStore } from '../ports/access-token-blocklist-store.js';
import type { RefreshTokenRepository } from '../ports/refresh-token-repository.js';

export interface RevokeTokenInput {
  refreshToken: string;
  accessTokenJti: string;
  accessTokenExpiresAt: number;
}

export class RevokeTokenUseCase {
  constructor(
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly accessTokenBlocklistStore: AccessTokenBlocklistStore,
  ) { }

  public async execute(input: RevokeTokenInput): Promise<void> {
    if (!input.refreshToken.trim()) {
      throw new ApplicationError('Refresh token is required', 'INVALID_REVOKE_INPUT', 400);
    }

    if (!input.accessTokenJti.trim()) {
      throw new ApplicationError('Access token identifier is required', 'INVALID_REVOKE_INPUT', 400);
    }

    if (input.accessTokenExpiresAt <= 0) {
      throw new ApplicationError('Access token expiration is invalid', 'INVALID_REVOKE_INPUT', 400);
    }

    const currentRefreshToken = await this.refreshTokenRepository.findByToken(input.refreshToken);

    if (!currentRefreshToken) {
      throw new ApplicationError('Refresh token not found', 'REFRESH_TOKEN_NOT_FOUND', 404);
    }

    await this.refreshTokenRepository.revokeByToken(input.refreshToken);
    await this.accessTokenBlocklistStore.revoke(input.accessTokenJti, input.accessTokenExpiresAt);
  }
}
