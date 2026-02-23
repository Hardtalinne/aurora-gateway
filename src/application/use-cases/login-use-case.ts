import { RefreshToken } from '../../domain/entities/refresh-token.js';

import { ApplicationError } from '../errors/application-error.js';
import type { HashService } from '../ports/hash-service.js';
import type { RefreshTokenRepository } from '../ports/refresh-token-repository.js';
import type { TokenService } from '../ports/token-service.js';
import type { UserRepository } from '../ports/user-repository.js';

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginOutput {
  accessToken: string;
  refreshToken: string;
}

export class LoginUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly hashService: HashService,
    private readonly tokenService: TokenService,
    private readonly refreshTokenTtlInSeconds: number,
  ) { }

  public async execute(input: LoginInput): Promise<LoginOutput> {
    const user = await this.userRepository.findByEmail(input.email);

    if (!user) {
      throw new ApplicationError('Invalid credentials', 'INVALID_CREDENTIALS', 401);
    }

    const passwordMatches = await this.hashService.compare(input.password, user.passwordHash);

    if (!passwordMatches) {
      throw new ApplicationError('Invalid credentials', 'INVALID_CREDENTIALS', 401);
    }

    const accessToken = await this.tokenService.generateAccessToken({
      sub: user.id,
      email: user.email,
      roles: user.roles,
    });

    const refreshTokenValue = await this.tokenService.generateRefreshToken({ sub: user.id });

    const refreshToken = RefreshToken.issue({
      userId: user.id,
      token: refreshTokenValue,
      ttlInSeconds: this.refreshTokenTtlInSeconds,
    });

    await this.refreshTokenRepository.save(refreshToken);

    return {
      accessToken,
      refreshToken: refreshToken.token,
    };
  }
}
