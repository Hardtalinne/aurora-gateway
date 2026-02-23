import { describe, expect, it, vi } from 'vitest';

import { ApplicationError, ValidateTokenUseCase } from '../../../src/application/index.js';

describe('ValidateTokenUseCase', () => {
  const tokenService = {
    generateAccessToken: vi.fn(),
    generateRefreshToken: vi.fn(),
    verifyAccessToken: vi.fn(),
    getJwks: vi.fn(),
  };

  const useCase = new ValidateTokenUseCase(tokenService);

  it('returns decoded claims for a valid token', async () => {
    tokenService.verifyAccessToken.mockResolvedValue({
      sub: 'user-1',
      email: 'user@example.com',
      roles: ['user'],
      iat: 1,
      exp: 2,
    });

    const result = await useCase.execute({ accessToken: 'token' });

    expect(result.sub).toBe('user-1');
    expect(result.email).toBe('user@example.com');
  });

  it('throws when access token is empty', async () => {
    await expect(useCase.execute({ accessToken: ' ' })).rejects.toBeInstanceOf(ApplicationError);
  });
});
