import { describe, expect, it, vi } from 'vitest';

import { ApplicationError, ValidateTokenUseCase } from '../../../src/application/index.js';

describe('ValidateTokenUseCase', () => {
  const tokenService = {
    generateAccessToken: vi.fn(),
    generateRefreshToken: vi.fn(),
    verifyAccessToken: vi.fn(),
    getJwks: vi.fn(),
  };

  const accessTokenBlocklistStore = {
    revoke: vi.fn(),
    isRevoked: vi.fn(),
  };

  const useCase = new ValidateTokenUseCase(tokenService, accessTokenBlocklistStore);

  it('returns decoded claims for a valid token', async () => {
    tokenService.verifyAccessToken.mockResolvedValue({
      sub: 'user-1',
      jti: 'jti-1',
      email: 'user@example.com',
      roles: ['user'],
      iat: 1,
      exp: 2,
    });
    accessTokenBlocklistStore.isRevoked.mockResolvedValue(false);

    const result = await useCase.execute({ accessToken: 'token' });

    expect(result.sub).toBe('user-1');
    expect(result.email).toBe('user@example.com');
  });

  it('throws when access token is empty', async () => {
    await expect(useCase.execute({ accessToken: ' ' })).rejects.toBeInstanceOf(ApplicationError);
  });

  it('throws when token has been revoked', async () => {
    tokenService.verifyAccessToken.mockResolvedValue({
      sub: 'user-1',
      jti: 'jti-2',
      email: 'user@example.com',
      roles: ['user'],
      iat: 1,
      exp: 2,
    });
    accessTokenBlocklistStore.isRevoked.mockResolvedValue(true);

    await expect(useCase.execute({ accessToken: 'token' })).rejects.toBeInstanceOf(ApplicationError);
  });
});
