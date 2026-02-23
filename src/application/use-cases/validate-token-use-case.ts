import { ApplicationError } from '../errors/application-error.js';
import type { TokenService, ValidatedAccessToken } from '../ports/token-service.js';

export interface ValidateTokenInput {
  accessToken: string;
}

export class ValidateTokenUseCase {
  constructor(private readonly tokenService: TokenService) {}

  public async execute(input: ValidateTokenInput): Promise<ValidatedAccessToken> {
    if (!input.accessToken.trim()) {
      throw new ApplicationError('Access token is required', 'ACCESS_TOKEN_REQUIRED', 400);
    }

    return this.tokenService.verifyAccessToken(input.accessToken);
  }
}
