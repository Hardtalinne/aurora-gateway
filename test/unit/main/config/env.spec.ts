import { afterAll, beforeEach, describe, expect, it } from 'vitest';

const ENV_MODULE_PATH = '../../../../src/main/config/env.ts';

const originalEnv = { ...process.env };

type EnvModule = {
  env: {
    NODE_ENV: 'development' | 'test' | 'production';
    OAUTH2_ENABLED: boolean;
  };
};

const loadEnvModule = async (): Promise<EnvModule> =>
  import(`${ENV_MODULE_PATH}?cacheBust=${Date.now()}-${Math.random().toString(36).slice(2)}`) as Promise<EnvModule>;

describe('environment security validation', () => {
  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('allows development defaults outside production', async () => {
    process.env.NODE_ENV = 'development';
    process.env.JWT_SECRET = 'change-this-development-secret-key-123';
    process.env.ADMIN_SEED_PASSWORD = 'change-me-123';

    const module = await loadEnvModule();

    expect(module.env.NODE_ENV).toBe('development');
  });

  it('fails in production when JWT secret uses development default', async () => {
    process.env.NODE_ENV = 'production';
    process.env.JWT_SECRET = 'change-this-development-secret-key-123';
    process.env.ADMIN_SEED_PASSWORD = 'very-strong-password-123';

    await expect(loadEnvModule()).rejects.toThrow(/JWT_SECRET/);
  });

  it('fails in production when OAuth2 is enabled without a full provider', async () => {
    process.env.NODE_ENV = 'production';
    process.env.JWT_SECRET = 'production-secret-that-is-very-long-and-unique-123';
    process.env.ADMIN_SEED_PASSWORD = 'very-strong-password-123';
    process.env.OAUTH2_ENABLED = 'true';
    process.env.OAUTH2_CALLBACK_BASE_URL = 'https://auth.example.com';
    process.env.GOOGLE_CLIENT_ID = 'google-id';
    delete process.env.GOOGLE_CLIENT_SECRET;

    await expect(loadEnvModule()).rejects.toThrow(/GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET/);
  });

  it('passes in production with hardened secrets and valid OAuth2 config', async () => {
    process.env.NODE_ENV = 'production';
    process.env.JWT_SECRET = 'production-secret-that-is-very-long-and-unique-123';
    process.env.ADMIN_SEED_PASSWORD = 'very-strong-password-123';
    process.env.OAUTH2_ENABLED = 'true';
    process.env.OAUTH2_CALLBACK_BASE_URL = 'https://auth.example.com';
    process.env.GOOGLE_CLIENT_ID = 'google-id';
    process.env.GOOGLE_CLIENT_SECRET = 'google-secret';

    const module = await loadEnvModule();

    expect(module.env.NODE_ENV).toBe('production');
    expect(module.env.OAUTH2_ENABLED).toBe(true);
  });
});
