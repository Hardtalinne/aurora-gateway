import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../../src/main/app.js';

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
});
