import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../../src/main/app.js';

interface LoginResponseBody {
  accessToken: string;
  refreshToken: string;
}

interface ValidateResponseBody {
  email: string;
}

interface JwksResponseBody {
  keys: Array<Record<string, unknown>>;
}

describe('Auth routes', () => {
  it('authenticates seeded user and validates access token', async () => {
    const app = createApp();

    const loginResponse = await request(app).post('/v1/auth/login').send({
      email: 'admin@aurora.local',
      password: 'change-me-123',
    });

    expect(loginResponse.status).toBe(200);
    const loginBody = loginResponse.body as LoginResponseBody;

    expect(loginBody.accessToken).toBeTypeOf('string');
    expect(loginBody.refreshToken).toBeTypeOf('string');

    const validateResponse = await request(app)
      .get('/v1/auth/validate')
      .set('authorization', `Bearer ${loginBody.accessToken}`);

    expect(validateResponse.status).toBe(200);
    const validateBody = validateResponse.body as ValidateResponseBody;

    expect(validateBody.email).toBe('admin@aurora.local');
  });

  it('refreshes tokens', async () => {
    const app = createApp();

    const loginResponse = await request(app).post('/v1/auth/login').send({
      email: 'admin@aurora.local',
      password: 'change-me-123',
    });

    const loginBody = loginResponse.body as LoginResponseBody;

    const refreshResponse = await request(app).post('/v1/auth/refresh').send({
      refreshToken: loginBody.refreshToken,
    });

    const refreshBody = refreshResponse.body as LoginResponseBody;

    expect(refreshResponse.status).toBe(200);
    expect(refreshBody.accessToken).toBeTypeOf('string');
    expect(refreshBody.refreshToken).toBeTypeOf('string');
  });

  it('exposes public keys at JWKS endpoint', async () => {
    const app = createApp();

    const jwksResponse = await request(app).get('/.well-known/jwks.json');

    expect(jwksResponse.status).toBe(200);

    const jwksBody = jwksResponse.body as JwksResponseBody;

    expect(Array.isArray(jwksBody.keys)).toBe(true);
    expect(jwksBody.keys.length).toBeGreaterThan(0);
  });
});
