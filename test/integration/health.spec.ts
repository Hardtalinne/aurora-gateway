import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../../src/main/app.js';

interface OpenApiResponseBody {
  openapi: string;
  info: {
    title: string;
  };
}

describe('Health routes', () => {
  it('returns liveness status on GET /health', async () => {
    const app = createApp();

    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: 'ok',
      service: 'aurora-gateway',
    });
  });

  it('returns readiness status on GET /ready', async () => {
    const app = createApp();

    const response = await request(app).get('/ready');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: 'ready',
      checks: { app: 'up' },
    });
  });

  it('serves OpenAPI json on GET /openapi.json', async () => {
    const app = createApp();

    const response = await request(app).get('/openapi.json');

    expect(response.status).toBe(200);
    const body = response.body as OpenApiResponseBody;

    expect(body.openapi).toBe('3.1.0');
    expect(body.info.title).toBe('aurora-gateway API');
  });

  it('serves Swagger UI on GET /docs', async () => {
    const app = createApp();

    const response = await request(app).get('/docs');

    expect(response.status).toBe(301);
  });
});
