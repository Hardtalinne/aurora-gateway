import request from 'supertest';
import { describe, expect, it } from 'vitest';

import type {
  OAuth2AuthorizationUrlInput,
  OAuth2ExchangeCodeInput,
  OAuth2Provider,
  OAuth2UserProfile,
} from '../../src/application/ports/oauth2-provider.js';
import { createApp } from '../../src/main/app.js';
import { createContainer } from '../../src/main/container.js';

class FakeGoogleOAuth2Provider implements OAuth2Provider {
  public readonly name = 'google' as const;

  public getAuthorizationUrl(input: OAuth2AuthorizationUrlInput): string {
    const url = new URL('https://fake-idp.local/authorize');
    url.searchParams.set('state', input.state);

    return url.toString();
  }

  public async exchangeCodeForProfile(input: OAuth2ExchangeCodeInput): Promise<OAuth2UserProfile> {
    if (input.code === 'first-code') {
      return {
        provider: 'google',
        providerUserId: 'google-user-1',
        email: 'admin@aurora.local',
        emailVerified: true,
        displayName: 'Admin One',
      };
    }

    if (input.code === 'second-code') {
      return {
        provider: 'google',
        providerUserId: 'google-user-2',
        email: 'admin@aurora.local',
        emailVerified: true,
        displayName: 'Admin Two',
      };
    }

    return {
      provider: 'google',
      providerUserId: 'google-user-default',
      email: 'admin@aurora.local',
      emailVerified: true,
      displayName: 'Admin Default',
    };
  }
}

function createOAuth2EnabledApp() {
  const provider = new FakeGoogleOAuth2Provider();
  const container = createContainer({
    oauth2Providers: new Map([['google', provider]]),
  });

  return createApp(container);
}

async function startOAuth2AndGetState(app: ReturnType<typeof createOAuth2EnabledApp>): Promise<string> {
  const startResponse = await request(app).get('/v1/auth/oauth2/google');

  expect(startResponse.status).toBe(302);

  const location = startResponse.header.location;

  expect(location).toBeTypeOf('string');

  const state = new URL(location as string).searchParams.get('state');

  expect(state).toBeTypeOf('string');

  return state as string;
}

describe('OAuth2 callback integration', () => {
  it('issues local tokens from callback flow when provider is configured', async () => {
    const app = createOAuth2EnabledApp();
    const state = await startOAuth2AndGetState(app);

    const callbackResponse = await request(app)
      .get('/v1/auth/oauth2/google/callback')
      .query({
        code: 'first-code',
        state,
      });

    expect(callbackResponse.status).toBe(200);
    expect(callbackResponse.body.accessToken).toBeTypeOf('string');
    expect(callbackResponse.body.refreshToken).toBeTypeOf('string');
  });

  it('returns conflict when same user tries to link different provider account', async () => {
    const app = createOAuth2EnabledApp();

    const firstState = await startOAuth2AndGetState(app);
    const firstCallback = await request(app)
      .get('/v1/auth/oauth2/google/callback')
      .query({
        code: 'first-code',
        state: firstState,
      });

    expect(firstCallback.status).toBe(200);

    const secondState = await startOAuth2AndGetState(app);
    const secondCallback = await request(app)
      .get('/v1/auth/oauth2/google/callback')
      .query({
        code: 'second-code',
        state: secondState,
      });

    expect(secondCallback.status).toBe(409);
    expect(secondCallback.body.error).toBe('OAUTH2_IDENTITY_CONFLICT');
  });
});
