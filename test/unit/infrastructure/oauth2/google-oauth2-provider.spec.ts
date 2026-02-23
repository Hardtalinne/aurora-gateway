import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApplicationError } from '../../../../src/application/errors/application-error.js';
import { GoogleOAuth2Provider } from '../../../../src/infrastructure/oauth2/google-oauth2-provider.js';

function createJsonResponse(ok: boolean, payload: unknown): Response {
  return {
    ok,
    json: async () => payload,
  } as Response;
}

describe('GoogleOAuth2Provider', () => {
  const provider = new GoogleOAuth2Provider({
    clientId: 'google-client-id',
    clientSecret: 'google-client-secret',
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('throws when token exchange fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(createJsonResponse(false, {}));

    await expect(
      provider.exchangeCodeForProfile({
        code: 'oauth-code',
        codeVerifier: 'verifier',
        redirectUri: 'http://localhost:3000/v1/auth/oauth2/google/callback',
      }),
    ).rejects.toMatchObject<ApplicationError>({
      code: 'OAUTH2_CODE_EXCHANGE_FAILED',
    });
  });

  it('throws when profile request fails', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(createJsonResponse(true, { access_token: 'token' }))
      .mockResolvedValueOnce(createJsonResponse(false, {}));

    await expect(
      provider.exchangeCodeForProfile({
        code: 'oauth-code',
        codeVerifier: 'verifier',
        redirectUri: 'http://localhost:3000/v1/auth/oauth2/google/callback',
      }),
    ).rejects.toMatchObject<ApplicationError>({
      code: 'OAUTH2_PROFILE_FETCH_FAILED',
    });
  });

  it('throws when profile does not contain email', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(createJsonResponse(true, { access_token: 'token' }))
      .mockResolvedValueOnce(
        createJsonResponse(true, {
          sub: 'google-123',
          email: '',
          email_verified: true,
        }),
      );

    await expect(
      provider.exchangeCodeForProfile({
        code: 'oauth-code',
        codeVerifier: 'verifier',
        redirectUri: 'http://localhost:3000/v1/auth/oauth2/google/callback',
      }),
    ).rejects.toMatchObject<ApplicationError>({
      code: 'OAUTH2_PROFILE_INVALID',
    });
  });

  it('returns normalized profile on success', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(createJsonResponse(true, { access_token: 'token' }))
      .mockResolvedValueOnce(
        createJsonResponse(true, {
          sub: 'google-123',
          email: 'User@Example.com',
          email_verified: true,
          name: 'Google User',
        }),
      );

    const result = await provider.exchangeCodeForProfile({
      code: 'oauth-code',
      codeVerifier: 'verifier',
      redirectUri: 'http://localhost:3000/v1/auth/oauth2/google/callback',
    });

    expect(result).toEqual({
      provider: 'google',
      providerUserId: 'google-123',
      email: 'user@example.com',
      emailVerified: true,
      displayName: 'Google User',
    });
  });
});
