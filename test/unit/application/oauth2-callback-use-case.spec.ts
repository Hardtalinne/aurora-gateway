import { beforeEach, describe, expect, it, vi } from 'vitest';

import { OAuth2CallbackUseCase } from '../../../src/application/use-cases/oauth2-callback-use-case.js';
import { User } from '../../../src/domain/entities/user.js';

describe('OAuth2CallbackUseCase', () => {
  const stateStore = {
    save: vi.fn(),
    consume: vi.fn(),
  };

  const userRepository = {
    findByEmail: vi.fn(),
    findById: vi.fn(),
    save: vi.fn(),
  };

  const oauth2IdentityRepository = {
    findByProviderAccount: vi.fn(),
    findByUserProvider: vi.fn(),
    upsert: vi.fn(),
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

  const hashService = {
    hash: vi.fn(),
    compare: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('issues local tokens from oauth profile and creates user when missing', async () => {
    const provider = {
      name: 'google' as const,
      getAuthorizationUrl: vi.fn(),
      exchangeCodeForProfile: vi.fn().mockResolvedValue({
        provider: 'google' as const,
        providerUserId: 'google-123',
        email: 'oauth@example.com',
        emailVerified: true,
        displayName: 'OAuth User',
      }),
    };

    stateStore.consume.mockResolvedValue({
      provider: 'google',
      codeVerifier: 'verifier-123',
      expiresAt: new Date(Date.now() + 60_000),
    });

    userRepository.findByEmail.mockResolvedValue(null);
    oauth2IdentityRepository.findByProviderAccount.mockResolvedValue(null);
    hashService.hash.mockResolvedValue('$2b$12$oauthgeneratedpasswordhash1234567890123');
    tokenService.generateAccessToken.mockResolvedValue('access-token');
    tokenService.generateRefreshToken.mockResolvedValue('refresh-token');

    const useCase = new OAuth2CallbackUseCase(
      new Map([['google', provider]]),
      stateStore,
      userRepository,
      oauth2IdentityRepository,
      refreshTokenRepository,
      tokenService,
      hashService,
      3600,
      'http://localhost:3000',
      ['http://localhost:3000'],
    );

    const result = await useCase.execute({
      provider: 'google',
      code: 'oauth-code',
      state: 'oauth-state',
      clientIp: '127.0.0.1',
      userAgent: 'vitest-agent',
    });

    expect(result).toEqual({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });

    expect(provider.exchangeCodeForProfile).toHaveBeenCalledWith({
      code: 'oauth-code',
      codeVerifier: 'verifier-123',
      redirectUri: 'http://localhost:3000/v1/auth/oauth2/google/callback',
    });
    expect(oauth2IdentityRepository.upsert).toHaveBeenCalledOnce();
    expect(userRepository.save).toHaveBeenCalledOnce();
    expect(refreshTokenRepository.save).toHaveBeenCalledOnce();
  });

  it('uses existing user when email already exists', async () => {
    const provider = {
      name: 'google' as const,
      getAuthorizationUrl: vi.fn(),
      exchangeCodeForProfile: vi.fn().mockResolvedValue({
        provider: 'google' as const,
        providerUserId: 'google-123',
        email: 'admin@aurora.local',
        emailVerified: true,
      }),
    };

    stateStore.consume.mockResolvedValue({
      provider: 'google',
      codeVerifier: 'verifier-123',
      expiresAt: new Date(Date.now() + 60_000),
    });

    const user = User.create({
      email: 'admin@aurora.local',
      passwordHash: '$2b$12$1234567890123456789012345678901234567890',
      roles: ['admin'],
    });

    oauth2IdentityRepository.findByProviderAccount.mockResolvedValue(null);
    userRepository.findByEmail.mockResolvedValue(user);
    oauth2IdentityRepository.findByUserProvider.mockResolvedValue(null);
    tokenService.generateAccessToken.mockResolvedValue('access-token');
    tokenService.generateRefreshToken.mockResolvedValue('refresh-token');

    const useCase = new OAuth2CallbackUseCase(
      new Map([['google', provider]]),
      stateStore,
      userRepository,
      oauth2IdentityRepository,
      refreshTokenRepository,
      tokenService,
      hashService,
      3600,
      'http://localhost:3000',
      ['http://localhost:3000'],
    );

    await useCase.execute({
      provider: 'google',
      code: 'oauth-code',
      state: 'oauth-state',
      clientIp: '127.0.0.1',
      userAgent: 'vitest-agent',
    });

    expect(userRepository.save).not.toHaveBeenCalled();
    expect(oauth2IdentityRepository.upsert).toHaveBeenCalledOnce();
  });

  it('uses linked user when oauth2 identity already exists', async () => {
    const provider = {
      name: 'google' as const,
      getAuthorizationUrl: vi.fn(),
      exchangeCodeForProfile: vi.fn().mockResolvedValue({
        provider: 'google' as const,
        providerUserId: 'google-123',
        email: 'admin@aurora.local',
        emailVerified: true,
      }),
    };

    stateStore.consume.mockResolvedValue({
      provider: 'google',
      codeVerifier: 'verifier-123',
      expiresAt: new Date(Date.now() + 60_000),
    });

    const user = User.create({
      email: 'admin@aurora.local',
      passwordHash: '$2b$12$1234567890123456789012345678901234567890',
      roles: ['admin'],
    });

    oauth2IdentityRepository.findByProviderAccount.mockResolvedValue({
      provider: 'google',
      providerUserId: 'google-123',
      userId: user.id,
      email: 'admin@aurora.local',
    });
    userRepository.findById.mockResolvedValue(user);
    tokenService.generateAccessToken.mockResolvedValue('access-token');
    tokenService.generateRefreshToken.mockResolvedValue('refresh-token');

    const useCase = new OAuth2CallbackUseCase(
      new Map([['google', provider]]),
      stateStore,
      userRepository,
      oauth2IdentityRepository,
      refreshTokenRepository,
      tokenService,
      hashService,
      3600,
      'http://localhost:3000',
      ['http://localhost:3000'],
    );

    await useCase.execute({
      provider: 'google',
      code: 'oauth-code',
      state: 'oauth-state',
      clientIp: '127.0.0.1',
      userAgent: 'vitest-agent',
    });

    expect(userRepository.findByEmail).not.toHaveBeenCalled();
    expect(userRepository.save).not.toHaveBeenCalled();
    expect(oauth2IdentityRepository.upsert).toHaveBeenCalledOnce();
  });

  it('throws conflict when user already has provider linked to different providerUserId', async () => {
    const provider = {
      name: 'google' as const,
      getAuthorizationUrl: vi.fn(),
      exchangeCodeForProfile: vi.fn().mockResolvedValue({
        provider: 'google' as const,
        providerUserId: 'google-new-id',
        email: 'admin@aurora.local',
        emailVerified: true,
      }),
    };

    stateStore.consume.mockResolvedValue({
      provider: 'google',
      codeVerifier: 'verifier-123',
      expiresAt: new Date(Date.now() + 60_000),
    });

    const user = User.create({
      email: 'admin@aurora.local',
      passwordHash: '$2b$12$1234567890123456789012345678901234567890',
      roles: ['admin'],
    });

    oauth2IdentityRepository.findByProviderAccount.mockResolvedValue(null);
    userRepository.findByEmail.mockResolvedValue(user);
    oauth2IdentityRepository.findByUserProvider.mockResolvedValue({
      provider: 'google',
      providerUserId: 'google-old-id',
      userId: user.id,
      email: 'admin@aurora.local',
    });

    const useCase = new OAuth2CallbackUseCase(
      new Map([['google', provider]]),
      stateStore,
      userRepository,
      oauth2IdentityRepository,
      refreshTokenRepository,
      tokenService,
      hashService,
      3600,
      'http://localhost:3000',
      ['http://localhost:3000'],
    );

    await expect(
      useCase.execute({
        provider: 'google',
        code: 'oauth-code',
        state: 'oauth-state',
        clientIp: '127.0.0.1',
        userAgent: 'vitest-agent',
      }),
    ).rejects.toMatchObject({
      code: 'OAUTH2_IDENTITY_CONFLICT',
    });
  });

  it('throws when provider profile does not match callback provider', async () => {
    const provider = {
      name: 'google' as const,
      getAuthorizationUrl: vi.fn(),
      exchangeCodeForProfile: vi.fn().mockResolvedValue({
        provider: 'github' as const,
        providerUserId: 'gh-123',
        email: 'admin@aurora.local',
        emailVerified: true,
      }),
    };

    stateStore.consume.mockResolvedValue({
      provider: 'google',
      codeVerifier: 'verifier-123',
      expiresAt: new Date(Date.now() + 60_000),
    });

    const useCase = new OAuth2CallbackUseCase(
      new Map([['google', provider]]),
      stateStore,
      userRepository,
      oauth2IdentityRepository,
      refreshTokenRepository,
      tokenService,
      hashService,
      3600,
      'http://localhost:3000',
      ['http://localhost:3000'],
    );

    await expect(
      useCase.execute({
        provider: 'google',
        code: 'oauth-code',
        state: 'oauth-state',
        clientIp: '127.0.0.1',
        userAgent: 'vitest-agent',
      }),
    ).rejects.toMatchObject({
      code: 'OAUTH2_PROFILE_INVALID',
    });
  });

  it('throws when linked identity points to missing user', async () => {
    const provider = {
      name: 'google' as const,
      getAuthorizationUrl: vi.fn(),
      exchangeCodeForProfile: vi.fn().mockResolvedValue({
        provider: 'google' as const,
        providerUserId: 'google-123',
        email: 'admin@aurora.local',
        emailVerified: true,
      }),
    };

    stateStore.consume.mockResolvedValue({
      provider: 'google',
      codeVerifier: 'verifier-123',
      expiresAt: new Date(Date.now() + 60_000),
    });

    oauth2IdentityRepository.findByProviderAccount.mockResolvedValue({
      provider: 'google',
      providerUserId: 'google-123',
      userId: 'missing-user-id',
      email: 'admin@aurora.local',
    });
    userRepository.findById.mockResolvedValue(null);

    const useCase = new OAuth2CallbackUseCase(
      new Map([['google', provider]]),
      stateStore,
      userRepository,
      oauth2IdentityRepository,
      refreshTokenRepository,
      tokenService,
      hashService,
      3600,
      'http://localhost:3000',
      ['http://localhost:3000'],
    );

    await expect(
      useCase.execute({
        provider: 'google',
        code: 'oauth-code',
        state: 'oauth-state',
        clientIp: '127.0.0.1',
        userAgent: 'vitest-agent',
      }),
    ).rejects.toMatchObject({
      code: 'OAUTH2_IDENTITY_INVALID',
    });
  });

  it('throws when oauth state does not match callback provider', async () => {
    const provider = {
      name: 'google' as const,
      getAuthorizationUrl: vi.fn(),
      exchangeCodeForProfile: vi.fn(),
    };

    stateStore.consume.mockResolvedValue({
      provider: 'github',
      codeVerifier: 'verifier-123',
      expiresAt: new Date(Date.now() + 60_000),
    });

    const useCase = new OAuth2CallbackUseCase(
      new Map([['google', provider]]),
      stateStore,
      userRepository,
      oauth2IdentityRepository,
      refreshTokenRepository,
      tokenService,
      hashService,
      3600,
      'http://localhost:3000',
      ['http://localhost:3000'],
    );

    await expect(
      useCase.execute({
        provider: 'google',
        code: 'oauth-code',
        state: 'oauth-state',
        clientIp: '127.0.0.1',
        userAgent: 'vitest-agent',
      }),
    ).rejects.toMatchObject({
      code: 'INVALID_OAUTH2_STATE',
    });
  });

  it('throws when callback redirect origin is not in allowlist', async () => {
    const provider = {
      name: 'google' as const,
      getAuthorizationUrl: vi.fn(),
      exchangeCodeForProfile: vi.fn(),
    };

    stateStore.consume.mockResolvedValue({
      provider: 'google',
      codeVerifier: 'verifier-123',
      expiresAt: new Date(Date.now() + 60_000),
    });

    const useCase = new OAuth2CallbackUseCase(
      new Map([['google', provider]]),
      stateStore,
      userRepository,
      oauth2IdentityRepository,
      refreshTokenRepository,
      tokenService,
      hashService,
      3600,
      'http://localhost:3000',
      ['https://example.com'],
    );

    await expect(
      useCase.execute({
        provider: 'google',
        code: 'oauth-code',
        state: 'oauth-state',
        clientIp: '127.0.0.1',
        userAgent: 'vitest-agent',
      }),
    ).rejects.toMatchObject({
      code: 'OAUTH2_REDIRECT_NOT_ALLOWED',
    });
  });
});
