import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApplicationError, LoginUseCase } from '../../../src/application/index.js';
import { User } from '../../../src/domain/index.js';

describe('LoginUseCase', () => {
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

  const hashService = {
    hash: vi.fn(),
    compare: vi.fn(),
  };

  const tokenService = {
    generateAccessToken: vi.fn(),
    generateRefreshToken: vi.fn(),
    verifyAccessToken: vi.fn(),
    getJwks: vi.fn(),
  };

  const useCase = new LoginUseCase(
    userRepository,
    refreshTokenRepository,
    hashService,
    tokenService,
    3600,
  );

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns access and refresh tokens for valid credentials', async () => {
    const user = User.create({
      email: 'user@example.com',
      passwordHash: '$2b$12$1234567890123456789012345678901234567890',
    });

    userRepository.findByEmail.mockResolvedValue(user);
    hashService.compare.mockResolvedValue(true);
    tokenService.generateAccessToken.mockResolvedValue('access-token');
    tokenService.generateRefreshToken.mockResolvedValue('refresh-token');

    const result = await useCase.execute({
      email: 'user@example.com',
      password: 'password',
      clientIp: '127.0.0.1',
      userAgent: 'vitest-agent',
    });

    expect(result).toEqual({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
    expect(refreshTokenRepository.save).toHaveBeenCalledOnce();
  });

  it('throws when user does not exist', async () => {
    userRepository.findByEmail.mockResolvedValue(null);

    await expect(
      useCase.execute({
        email: 'missing@example.com',
        password: 'password',
        clientIp: '127.0.0.1',
        userAgent: 'vitest-agent',
      }),
    ).rejects.toBeInstanceOf(ApplicationError);
  });

  it('throws when password is invalid', async () => {
    const user = User.create({
      email: 'user@example.com',
      passwordHash: '$2b$12$1234567890123456789012345678901234567890',
    });

    userRepository.findByEmail.mockResolvedValue(user);
    hashService.compare.mockResolvedValue(false);

    await expect(
      useCase.execute({
        email: 'user@example.com',
        password: 'wrong-password',
        clientIp: '127.0.0.1',
        userAgent: 'vitest-agent',
      }),
    ).rejects.toBeInstanceOf(ApplicationError);
  });
});
