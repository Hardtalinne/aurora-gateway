import { describe, expect, it, vi } from 'vitest';

import { ApplicationError } from '../../../src/application/errors/application-error.js';
import { StartOAuth2UseCase } from '../../../src/application/use-cases/start-oauth2-use-case.js';
import type { OAuth2Provider } from '../../../src/application/ports/oauth2-provider.js';

describe('StartOAuth2UseCase', () => {
  const stateStore = {
    save: vi.fn(),
    consume: vi.fn(),
  };

  it('builds provider authorization url and persists oauth state', async () => {
    const provider: OAuth2Provider = {
      name: 'google',
      getAuthorizationUrl: vi.fn().mockReturnValue('https://accounts.google.com/mock-auth'),
      exchangeCodeForProfile: vi.fn(),
    };

    const useCase = new StartOAuth2UseCase(
      new Map([['google', provider]]),
      stateStore,
      'http://localhost:3000',
      ['http://localhost:3000'],
    );

    const result = await useCase.execute({ provider: 'google' });

    expect(result.authorizationUrl).toBe('https://accounts.google.com/mock-auth');
    expect(stateStore.save).toHaveBeenCalledOnce();
    expect(provider.getAuthorizationUrl).toHaveBeenCalledOnce();

    const providerInput = (provider.getAuthorizationUrl as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(providerInput.redirectUri).toBe('http://localhost:3000/v1/auth/oauth2/google/callback');
    expect(providerInput.state).toBeTypeOf('string');
    expect(providerInput.codeChallenge).toBeTypeOf('string');
  });

  it('throws when provider is unavailable', async () => {
    const useCase = new StartOAuth2UseCase(
      new Map(),
      stateStore,
      'http://localhost:3000',
      ['http://localhost:3000'],
    );

    await expect(useCase.execute({ provider: 'google' })).rejects.toBeInstanceOf(ApplicationError);
    await expect(useCase.execute({ provider: 'google' })).rejects.toMatchObject({
      code: 'OAUTH2_PROVIDER_UNAVAILABLE',
    });
  });

  it('throws when callback redirect origin is not in allowlist', async () => {
    const provider: OAuth2Provider = {
      name: 'google',
      getAuthorizationUrl: vi.fn(),
      exchangeCodeForProfile: vi.fn(),
    };

    const useCase = new StartOAuth2UseCase(
      new Map([['google', provider]]),
      stateStore,
      'http://localhost:3000',
      ['https://example.com'],
    );

    await expect(useCase.execute({ provider: 'google' })).rejects.toMatchObject({
      code: 'OAUTH2_REDIRECT_NOT_ALLOWED',
    });
  });

  it('throws when callback allowlist is empty', async () => {
    const provider: OAuth2Provider = {
      name: 'google',
      getAuthorizationUrl: vi.fn(),
      exchangeCodeForProfile: vi.fn(),
    };

    const useCase = new StartOAuth2UseCase(
      new Map([['google', provider]]),
      stateStore,
      'http://localhost:3000',
      [],
    );

    await expect(useCase.execute({ provider: 'google' })).rejects.toMatchObject({
      code: 'OAUTH2_REDIRECT_NOT_ALLOWED',
    });
  });
});
