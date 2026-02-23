import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../../src/main/app.js';

interface OpenApiResponseBody {
  openapi: string;
  info: {
    title: string;
  };
}

interface ReadyResponseBody {
  status: 'ready' | 'not_ready';
  checks: {
    app: 'up';
    persistence: 'up' | 'down' | 'skipped';
    cache: 'up' | 'down' | 'skipped';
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
    const body = response.body as ReadyResponseBody;

    expect(response.status).toBe(200);
    expect(body.status).toBe('ready');
    expect(body.checks.app).toBe('up');
    expect(body.checks.persistence).toBe('skipped');
    expect(body.checks.cache).toBe('skipped');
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

  it('exposes Prometheus metrics on GET /metrics', async () => {
    const app = createApp();

    const response = await request(app).get('/metrics');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/plain');
    expect(response.text).toContain('aurora_gateway_http_requests_total');
  });
});
