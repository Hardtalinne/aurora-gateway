import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { openApiDocument } from '../../src/main/http/openapi.js';
import { createApp } from '../../src/main/app.js';

type Method = 'get' | 'post';

type OpenApiPathItem = {
  get?: {
    responses?: Record<string, unknown>;
  };
  post?: {
    responses?: Record<string, unknown>;
  };
};

type OpenApiSpec = {
  paths: Record<string, OpenApiPathItem>;
};

interface LoginResponseBody {
  accessToken: string;
  refreshToken: string;
}

interface ValidateResponseBody {
  sub: string;
  email: string;
}

const OPENAPI_FILE_PATH = resolve(process.cwd(), 'openapi/openapi.json');

async function loadOpenApiFile(): Promise<OpenApiSpec> {
  const raw = await readFile(OPENAPI_FILE_PATH, 'utf-8');
  const parsed = JSON.parse(raw) as OpenApiSpec;

  return parsed;
}

function expectResponseInContract(spec: OpenApiSpec, path: string, method: Method, statusCode: number): void {
  const pathItem = spec.paths[path];
  expect(pathItem).toBeDefined();

  const operation = pathItem[method];
  expect(operation).toBeDefined();

  const responses = operation?.responses ?? {};
  expect(responses[String(statusCode)]).toBeDefined();
}

describe('OpenAPI contract', () => {
  it('keeps static openapi/openapi.json aligned with runtime openApiDocument', async () => {
    const fileSpec = await loadOpenApiFile();

    expect(fileSpec).toEqual(openApiDocument);
  });

  it('matches health endpoint response with contract', async () => {
    const app = createApp();
    const spec = await loadOpenApiFile();

    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expectResponseInContract(spec, '/health', 'get', response.status);
    expect(response.body.status).toBe('ok');
    expect(response.body.service).toBeTypeOf('string');
  });

  it('matches login success response with contract', async () => {
    const app = createApp();
    const spec = await loadOpenApiFile();

    const response = await request(app).post('/v1/auth/login').send({
      email: 'admin@aurora.local',
      password: 'change-me-123',
    });

    expect(response.status).toBe(200);
    expectResponseInContract(spec, '/v1/auth/login', 'post', response.status);

    const body = response.body as LoginResponseBody;
    expect(body.accessToken).toBeTypeOf('string');
    expect(body.refreshToken).toBeTypeOf('string');
  });

  it('matches login validation error response with contract', async () => {
    const app = createApp();
    const spec = await loadOpenApiFile();

    const response = await request(app).post('/v1/auth/login').send({
      email: 'admin@aurora.local',
    });

    expect(response.status).toBe(400);
    expectResponseInContract(spec, '/v1/auth/login', 'post', response.status);
  });

  it('matches refresh and revoke responses with contract', async () => {
    const app = createApp();
    const spec = await loadOpenApiFile();

    const loginResponse = await request(app).post('/v1/auth/login').send({
      email: 'admin@aurora.local',
      password: 'change-me-123',
    });

    const loginBody = loginResponse.body as LoginResponseBody;

    const refreshResponse = await request(app).post('/v1/auth/refresh').send({
      refreshToken: loginBody.refreshToken,
    });

    expect(refreshResponse.status).toBe(200);
    expectResponseInContract(spec, '/v1/auth/refresh', 'post', refreshResponse.status);

    const refreshBody = refreshResponse.body as LoginResponseBody;

    const revokeResponse = await request(app)
      .post('/v1/auth/revoke')
      .set('authorization', `Bearer ${refreshBody.accessToken}`)
      .send({ refreshToken: refreshBody.refreshToken });

    expect(revokeResponse.status).toBe(204);
    expectResponseInContract(spec, '/v1/auth/revoke', 'post', revokeResponse.status);
  });

  it('matches validate unauthorized response with contract', async () => {
    const app = createApp();
    const spec = await loadOpenApiFile();

    const response = await request(app).get('/v1/auth/validate');

    expect(response.status).toBe(400);
    expectResponseInContract(spec, '/v1/auth/validate', 'get', response.status);
  });

  it('matches validate success response with contract', async () => {
    const app = createApp();
    const spec = await loadOpenApiFile();

    const loginResponse = await request(app).post('/v1/auth/login').send({
      email: 'admin@aurora.local',
      password: 'change-me-123',
    });

    const loginBody = loginResponse.body as LoginResponseBody;

    const validateResponse = await request(app)
      .get('/v1/auth/validate')
      .set('authorization', `Bearer ${loginBody.accessToken}`);

    expect(validateResponse.status).toBe(200);
    expectResponseInContract(spec, '/v1/auth/validate', 'get', validateResponse.status);

    const validateBody = validateResponse.body as ValidateResponseBody;
    expect(validateBody.sub).toBeTypeOf('string');
    expect(validateBody.email).toBe('admin@aurora.local');
  });
});
