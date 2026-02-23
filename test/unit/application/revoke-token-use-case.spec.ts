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

  const useCase = new RevokeTokenUseCase(refreshTokenRepository);

  it('revokes an existing refresh token', async () => {
    const token = RefreshToken.issue({
      userId: 'user-1',
      token: 'refresh-token',
      ttlInSeconds: 3600,
    });

    refreshTokenRepository.findByToken.mockResolvedValue(token);
    refreshTokenRepository.revokeByToken.mockResolvedValue(undefined);

    await useCase.execute({ refreshToken: 'refresh-token' });

    expect(refreshTokenRepository.revokeByToken).toHaveBeenCalledWith('refresh-token');
  });

  it('throws when refresh token is missing', async () => {
    await expect(useCase.execute({ refreshToken: ' ' })).rejects.toBeInstanceOf(ApplicationError);
  });

  it('throws when refresh token does not exist', async () => {
    refreshTokenRepository.findByToken.mockResolvedValue(null);

    await expect(useCase.execute({ refreshToken: 'missing' })).rejects.toBeInstanceOf(ApplicationError);
  });
});
