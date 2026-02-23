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

  it('rejects refresh token when client fingerprint changes', async () => {
    const app = createApp();

    const loginResponse = await request(app)
      .post('/v1/auth/login')
      .set('user-agent', 'agent-a')
      .send({
        email: 'admin@aurora.local',
        password: 'change-me-123',
      });

    const loginBody = loginResponse.body as LoginResponseBody;

    const refreshResponse = await request(app)
      .post('/v1/auth/refresh')
      .set('user-agent', 'agent-b')
      .send({
        refreshToken: loginBody.refreshToken,
      });

    expect(refreshResponse.status).toBe(401);
    expect(refreshResponse.body.error).toBe('INVALID_REFRESH_TOKEN_FINGERPRINT');

    const metricsResponse = await request(app).get('/metrics');
    expect(metricsResponse.status).toBe(200);
    expect(metricsResponse.text).toContain('aurora_gateway_auth_error_codes_total');
    expect(metricsResponse.text).toContain('code="INVALID_REFRESH_TOKEN_FINGERPRINT"');
  });

  it('returns current user claims on /v1/auth/me with valid bearer token', async () => {
    const app = createApp();

    const loginResponse = await request(app).post('/v1/auth/login').send({
      email: 'admin@aurora.local',
      password: 'change-me-123',
    });

    const loginBody = loginResponse.body as LoginResponseBody;

    const meResponse = await request(app)
      .get('/v1/auth/me')
      .set('authorization', `Bearer ${loginBody.accessToken}`);

    expect(meResponse.status).toBe(200);

    const meBody = meResponse.body as ValidateResponseBody;
    expect(meBody.email).toBe('admin@aurora.local');
  });

  it('blocks /v1/auth/me without token', async () => {
    const app = createApp();

    const meResponse = await request(app).get('/v1/auth/me');

    expect(meResponse.status).toBe(401);
  });

  it('allows admin route for admin token', async () => {
    const app = createApp();

    const loginResponse = await request(app).post('/v1/auth/login').send({
      email: 'admin@aurora.local',
      password: 'change-me-123',
    });

    const loginBody = loginResponse.body as LoginResponseBody;

    const adminResponse = await request(app)
      .get('/v1/admin/ping')
      .set('authorization', `Bearer ${loginBody.accessToken}`);

    expect(adminResponse.status).toBe(200);
    expect(adminResponse.body).toEqual({ status: 'ok', scope: 'admin' });
  });

  it('revokes refresh token and blocks subsequent refresh', async () => {
    const app = createApp();

    const loginResponse = await request(app).post('/v1/auth/login').send({
      email: 'admin@aurora.local',
      password: 'change-me-123',
    });

    const loginBody = loginResponse.body as LoginResponseBody;

    const revokeResponse = await request(app)
      .post('/v1/auth/revoke')
      .set('authorization', `Bearer ${loginBody.accessToken}`)
      .send({ refreshToken: loginBody.refreshToken });

    expect(revokeResponse.status).toBe(204);

    const refreshAfterRevokeResponse = await request(app).post('/v1/auth/refresh').send({
      refreshToken: loginBody.refreshToken,
    });

    expect(refreshAfterRevokeResponse.status).toBe(401);

    const meAfterRevokeResponse = await request(app)
      .get('/v1/auth/me')
      .set('authorization', `Bearer ${loginBody.accessToken}`);

    expect(meAfterRevokeResponse.status).toBe(401);
  });

  it('exposes public keys at JWKS endpoint', async () => {
    const app = createApp();

    const jwksResponse = await request(app).get('/.well-known/jwks.json');

    expect(jwksResponse.status).toBe(200);

    const jwksBody = jwksResponse.body as JwksResponseBody;

    expect(Array.isArray(jwksBody.keys)).toBe(true);
    expect(jwksBody.keys.length).toBeGreaterThan(0);
  });

  it('returns 400 for unsupported OAuth2 provider', async () => {
    const app = createApp();

    const response = await request(app).get('/v1/auth/oauth2/invalid-provider');

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('UNSUPPORTED_OAUTH2_PROVIDER');
  });

  it('returns 400 when OAuth2 provider is not configured', async () => {
    const app = createApp();

    const response = await request(app).get('/v1/auth/oauth2/google');

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('OAUTH2_PROVIDER_UNAVAILABLE');
  });

  it('returns 400 for unsupported OAuth2 callback provider', async () => {
    const app = createApp();

    const response = await request(app).get('/v1/auth/oauth2/invalid-provider/callback');

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('UNSUPPORTED_OAUTH2_PROVIDER');
  });

  it('returns 400 when OAuth2 callback does not provide code and state', async () => {
    const app = createApp();

    const response = await request(app).get('/v1/auth/oauth2/google/callback');

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('INVALID_OAUTH2_CALLBACK_INPUT');
  });
});
