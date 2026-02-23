import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApplicationError } from '../../../../src/application/errors/application-error.js';
import { GitHubOAuth2Provider } from '../../../../src/infrastructure/oauth2/github-oauth2-provider.js';

function createJsonResponse(ok: boolean, payload: unknown): Response {
  return {
    ok,
    json: async () => payload,
  } as Response;
}

describe('GitHubOAuth2Provider', () => {
  const provider = new GitHubOAuth2Provider({
    clientId: 'github-client-id',
    clientSecret: 'github-client-secret',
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
        redirectUri: 'http://localhost:3000/v1/auth/oauth2/github/callback',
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
        redirectUri: 'http://localhost:3000/v1/auth/oauth2/github/callback',
      }),
    ).rejects.toMatchObject<ApplicationError>({
      code: 'OAUTH2_PROFILE_FETCH_FAILED',
    });
  });

  it('throws when no verified email is available', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(createJsonResponse(true, { access_token: 'token' }))
      .mockResolvedValueOnce(
        createJsonResponse(true, {
          id: 123,
          login: 'github-user',
          name: 'GitHub User',
          email: null,
        }),
      )
      .mockResolvedValueOnce(createJsonResponse(false, {}));

    await expect(
      provider.exchangeCodeForProfile({
        code: 'oauth-code',
        codeVerifier: 'verifier',
        redirectUri: 'http://localhost:3000/v1/auth/oauth2/github/callback',
      }),
    ).rejects.toMatchObject<ApplicationError>({
      code: 'OAUTH2_PROFILE_INVALID',
    });
  });

  it('falls back to primary verified email endpoint and normalizes result', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(createJsonResponse(true, { access_token: 'token' }))
      .mockResolvedValueOnce(
        createJsonResponse(true, {
          id: 123,
          login: 'github-user',
          name: null,
          email: null,
        }),
      )
      .mockResolvedValueOnce(
        createJsonResponse(true, [
          { email: 'User@Example.com', verified: true, primary: true },
        ]),
      );

    const result = await provider.exchangeCodeForProfile({
      code: 'oauth-code',
      codeVerifier: 'verifier',
      redirectUri: 'http://localhost:3000/v1/auth/oauth2/github/callback',
    });

    expect(result).toEqual({
      provider: 'github',
      providerUserId: '123',
      email: 'user@example.com',
      emailVerified: true,
      displayName: 'github-user',
    });
  });
});
