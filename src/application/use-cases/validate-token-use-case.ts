import { ApplicationError } from '../errors/application-error.js';
import type { AccessTokenBlocklistStore } from '../ports/access-token-blocklist-store.js';
import type { TokenService, ValidatedAccessToken } from '../ports/token-service.js';

export interface ValidateTokenInput {
  accessToken: string;
}

export class ValidateTokenUseCase {
  constructor(
    private readonly tokenService: TokenService,
    private readonly accessTokenBlocklistStore: AccessTokenBlocklistStore,
  ) { }

  public async execute(input: ValidateTokenInput): Promise<ValidatedAccessToken> {
    if (!input.accessToken.trim()) {
      throw new ApplicationError('Access token is required', 'ACCESS_TOKEN_REQUIRED', 400);
    }

    const claims = await this.tokenService.verifyAccessToken(input.accessToken);

    if (!claims.jti.trim()) {
      throw new ApplicationError('Invalid token identifier', 'INVALID_TOKEN_IDENTIFIER', 401);
    }

    const revoked = await this.accessTokenBlocklistStore.isRevoked(claims.jti);

    if (revoked) {
      throw new ApplicationError('Token has been revoked', 'TOKEN_REVOKED', 401);
    }

    return claims;
  }
}
