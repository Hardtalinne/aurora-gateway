import { describe, expect, it, vi } from 'vitest';

import { ApplicationError, RevokeTokenUseCase } from '../../../src/application/index.js';
import { RefreshToken } from '../../../src/domain/index.js';

describe('RevokeTokenUseCase', () => {
  const refreshTokenRepository = {
    findByToken: vi.fn(),
    save: vi.fn(),
    revokeByToken: vi.fn(),
    revokeByUserId: vi.fn(),
  };

  const accessTokenBlocklistStore = {
    revoke: vi.fn(),
    isRevoked: vi.fn(),
  };

  const useCase = new RevokeTokenUseCase(refreshTokenRepository, accessTokenBlocklistStore);

  it('revokes an existing refresh token', async () => {
    const token = RefreshToken.issue({
      userId: 'user-1',
      token: 'refresh-token',
      clientFingerprintHash: 'fingerprint-hash-123',
      ttlInSeconds: 3600,
    });

    refreshTokenRepository.findByToken.mockResolvedValue(token);
    refreshTokenRepository.revokeByToken.mockResolvedValue(undefined);

    await useCase.execute({
      refreshToken: 'refresh-token',
      accessTokenJti: 'jti-1',
      accessTokenExpiresAt: Math.floor(Date.now() / 1000) + 120,
    });

    expect(refreshTokenRepository.revokeByToken).toHaveBeenCalledWith('refresh-token');
    expect(accessTokenBlocklistStore.revoke).toHaveBeenCalledWith(
      'jti-1',
      expect.any(Number),
    );
  });

  it('throws when refresh token is missing', async () => {
    await expect(
      useCase.execute({
        refreshToken: ' ',
        accessTokenJti: 'jti-1',
        accessTokenExpiresAt: Math.floor(Date.now() / 1000) + 120,
      }),
    ).rejects.toBeInstanceOf(ApplicationError);
  });

  it('throws when refresh token does not exist', async () => {
    refreshTokenRepository.findByToken.mockResolvedValue(null);

    await expect(
      useCase.execute({
        refreshToken: 'missing',
        accessTokenJti: 'jti-1',
        accessTokenExpiresAt: Math.floor(Date.now() / 1000) + 120,
      }),
    ).rejects.toBeInstanceOf(ApplicationError);
  });
});
