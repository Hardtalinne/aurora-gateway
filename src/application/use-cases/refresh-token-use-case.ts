import { RefreshToken } from '../../domain/entities/refresh-token.js';
import { createHash } from 'node:crypto';

import { ApplicationError } from '../errors/application-error.js';
import type { RefreshTokenRepository } from '../ports/refresh-token-repository.js';
import type { TokenService } from '../ports/token-service.js';
import type { UserRepository } from '../ports/user-repository.js';

export interface RefreshTokenInput {
  refreshToken: string;
  clientIp: string;
  userAgent: string;
}

export interface RefreshTokenOutput {
  accessToken: string;
  refreshToken: string;
}

export class RefreshTokenUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly tokenService: TokenService,
    private readonly refreshTokenTtlInSeconds: number,
  ) { }

  public async execute(input: RefreshTokenInput): Promise<RefreshTokenOutput> {
    const currentRefreshToken = await this.refreshTokenRepository.findByToken(input.refreshToken);

    if (!currentRefreshToken || !currentRefreshToken.isActive()) {
      throw new ApplicationError('Invalid refresh token', 'INVALID_REFRESH_TOKEN', 401);
    }

    const clientFingerprintHash = RefreshTokenUseCase.generateClientFingerprintHash(
      input.clientIp,
      input.userAgent,
    );

    if (!currentRefreshToken.matchesFingerprintHash(clientFingerprintHash)) {
      throw new ApplicationError('Invalid refresh token fingerprint', 'INVALID_REFRESH_TOKEN_FINGERPRINT', 401);
    }

    const user = await this.userRepository.findById(currentRefreshToken.userId);

    if (!user) {
      throw new ApplicationError('User not found', 'USER_NOT_FOUND', 404);
    }

    const newAccessToken = await this.tokenService.generateAccessToken({
      sub: user.id,
      email: user.email,
      roles: user.roles,
    });

    const newRefreshTokenValue = await this.tokenService.generateRefreshToken({ sub: user.id });

    const newRefreshToken = RefreshToken.issue({
      userId: user.id,
      token: newRefreshTokenValue,
      clientFingerprintHash,
      ttlInSeconds: this.refreshTokenTtlInSeconds,
    });

    await this.refreshTokenRepository.revokeByToken(currentRefreshToken.token);
    await this.refreshTokenRepository.save(newRefreshToken);

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken.token,
    };
  }

  private static generateClientFingerprintHash(clientIp: string, userAgent: string): string {
    const normalizedIp = clientIp.trim() || 'unknown-ip';
    const normalizedUserAgent = userAgent.trim().toLowerCase() || 'unknown-ua';

    return createHash('sha256').update(`${normalizedIp}|${normalizedUserAgent}`).digest('hex');
  }
}
