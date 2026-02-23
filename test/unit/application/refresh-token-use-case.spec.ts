import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';

import { ApplicationError, RefreshTokenUseCase } from '../../../src/application/index.js';
import { RefreshToken, User } from '../../../src/domain/index.js';

describe('RefreshTokenUseCase', () => {
  const clientIp = '127.0.0.1';
  const userAgent = 'vitest-agent';
  const clientFingerprintHash = createHash('sha256').update(`${clientIp}|${userAgent}`).digest('hex');

  const userRepository = {
    findByEmail: vi.fn(),
    findById: vi.fn(),
    save: vi.fn(),
  };

  const refreshTokenRepository = {
    findByToken: vi.fn(),
    save: vi.fn(),
    revokeByToken: vi.fn(),
    revokeByUserId: vi.fn(),
  };

  const tokenService = {
    generateAccessToken: vi.fn(),
    generateRefreshToken: vi.fn(),
    verifyAccessToken: vi.fn(),
    getJwks: vi.fn(),
  };

  const useCase = new RefreshTokenUseCase(userRepository, refreshTokenRepository, tokenService, 3600);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rotates refresh token and returns new token pair', async () => {
    const user = User.create({
      email: 'user@example.com',
      passwordHash: '$2b$12$1234567890123456789012345678901234567890',
    });

    const currentRefreshToken = RefreshToken.issue({
      userId: user.id,
      token: 'current-refresh-token',
      clientFingerprintHash,
      ttlInSeconds: 3600,
    });

    refreshTokenRepository.findByToken.mockResolvedValue(currentRefreshToken);
    userRepository.findById.mockResolvedValue(user);
    tokenService.generateAccessToken.mockResolvedValue('new-access-token');
    tokenService.generateRefreshToken.mockResolvedValue('new-refresh-token');

    const result = await useCase.execute({
      refreshToken: 'current-refresh-token',
      clientIp,
      userAgent,
    });

    expect(result).toEqual({
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
    });
    expect(refreshTokenRepository.revokeByToken).toHaveBeenCalledWith('current-refresh-token');
    expect(refreshTokenRepository.save).toHaveBeenCalledOnce();
  });

  it('throws when refresh token does not exist', async () => {
    refreshTokenRepository.findByToken.mockResolvedValue(null);

    await expect(useCase.execute({
      refreshToken: 'missing-token',
      clientIp,
      userAgent,
    })).rejects.toBeInstanceOf(
      ApplicationError,
    );
  });

  it('throws when user does not exist for token', async () => {
    const currentRefreshToken = RefreshToken.issue({
      userId: 'unknown-user',
      token: 'current-refresh-token',
      clientFingerprintHash,
      ttlInSeconds: 3600,
    });

    refreshTokenRepository.findByToken.mockResolvedValue(currentRefreshToken);
    userRepository.findById.mockResolvedValue(null);

    await expect(useCase.execute({
      refreshToken: 'current-refresh-token',
      clientIp,
      userAgent,
    })).rejects.toBeInstanceOf(
      ApplicationError,
    );
  });

  it('throws when refresh token fingerprint does not match client context', async () => {
    const user = User.create({
      email: 'user@example.com',
      passwordHash: '$2b$12$1234567890123456789012345678901234567890',
    });

    const currentRefreshToken = RefreshToken.issue({
      userId: user.id,
      token: 'current-refresh-token',
      clientFingerprintHash: 'different-fingerprint-hash',
      ttlInSeconds: 3600,
    });

    refreshTokenRepository.findByToken.mockResolvedValue(currentRefreshToken);

    await expect(useCase.execute({
      refreshToken: 'current-refresh-token',
      clientIp,
      userAgent,
    })).rejects.toBeInstanceOf(ApplicationError);
  });
});
