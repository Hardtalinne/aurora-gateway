import { randomUUID } from 'node:crypto';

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

const describeIfPrisma = process.env.PERSISTENCE_DRIVER === 'prisma' ? describe : describe.skip;

class FakeGoogleOAuth2Provider implements OAuth2Provider {
  public readonly name = 'google' as const;

  constructor(private readonly email: string) { }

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
        email: this.email,
        emailVerified: true,
        displayName: 'Prisma OAuth User',
      };
    }

    return {
      provider: 'google',
      providerUserId: 'google-user-2',
      email: this.email,
      emailVerified: true,
      displayName: 'Prisma OAuth User 2',
    };
  }
}

function createOAuth2PrismaApp(email: string) {
  const provider = new FakeGoogleOAuth2Provider(email);
  const container = createContainer({
    oauth2Providers: new Map([['google', provider]]),
  });

  return createApp(container);
}

async function startFlowAndReadState(app: ReturnType<typeof createOAuth2PrismaApp>): Promise<string> {
  const startResponse = await request(app).get('/v1/auth/oauth2/google');

  expect(startResponse.status).toBe(302);

  const location = startResponse.header.location;
  expect(location).toBeTypeOf('string');

  const state = new URL(location as string).searchParams.get('state');
  expect(state).toBeTypeOf('string');

  return state as string;
}

describeIfPrisma('OAuth2 + Prisma integration', () => {
  it('returns 409 when callback tries to relink same user to another provider account', async () => {
    const email = `${randomUUID()}@example.com`;
    const app = createOAuth2PrismaApp(email);

    const firstState = await startFlowAndReadState(app);
    const firstCallback = await request(app)
      .get('/v1/auth/oauth2/google/callback')
      .query({ code: 'first-code', state: firstState });

    expect(firstCallback.status).toBe(200);

    const secondState = await startFlowAndReadState(app);
    const secondCallback = await request(app)
      .get('/v1/auth/oauth2/google/callback')
      .query({ code: 'second-code', state: secondState });

    expect(secondCallback.status).toBe(409);
    expect(secondCallback.body.error).toBe('OAUTH2_IDENTITY_CONFLICT');
  });

  it('keeps returning 200 when callback repeats same provider account for same user', async () => {
    const email = `${randomUUID()}@example.com`;
    const app = createOAuth2PrismaApp(email);

    const firstState = await startFlowAndReadState(app);
    const firstCallback = await request(app)
      .get('/v1/auth/oauth2/google/callback')
      .query({ code: 'first-code', state: firstState });

    expect(firstCallback.status).toBe(200);

    const secondState = await startFlowAndReadState(app);
    const secondCallback = await request(app)
      .get('/v1/auth/oauth2/google/callback')
      .query({ code: 'first-code', state: secondState });

    expect(secondCallback.status).toBe(200);
    expect(secondCallback.body.accessToken).toBeTypeOf('string');
    expect(secondCallback.body.refreshToken).toBeTypeOf('string');
  });
});
