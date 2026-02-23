import { config as loadEnv } from 'dotenv';
import { z } from 'zod';

loadEnv();

const booleanFromEnv = z
  .union([z.boolean(), z.string()])
  .transform((value) => {
    if (typeof value === 'boolean') {
      return value;
    }

    return value.toLowerCase() === 'true';
  });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  APP_NAME: z.string().min(1).default('aurora-gateway'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  OTEL_ENABLED: booleanFromEnv.default(false),
  OTEL_EXPORTER_OTLP_ENDPOINT: z.string().url().optional(),
  METRICS_ENABLED: booleanFromEnv.default(true),
  METRICS_PREFIX: z.string().min(1).default('aurora_gateway_'),
  OAUTH2_ENABLED: booleanFromEnv.default(false),
  OAUTH2_CALLBACK_BASE_URL: z.string().url().optional(),
  OAUTH2_REDIRECT_ALLOWLIST: z.string().default('http://localhost:3000'),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_SECRET: z.string().optional(),
  PERSISTENCE_DRIVER: z.enum(['memory', 'prisma']).default('memory'),
  DATABASE_URL: z.string().optional(),
  CACHE_DRIVER: z.enum(['memory', 'redis']).default('memory'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  ADMIN_SEED_EMAIL: z.string().email().default('admin@aurora.local'),
  ADMIN_SEED_PASSWORD: z.string().min(8).default('change-me-123'),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(100),
  AUTH_RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(20),
  JWT_SECRET: z.string().min(32).default('change-this-development-secret-key-123'),
  JWT_KEY_ROTATION_INTERVAL_SECONDS: z.coerce.number().int().positive().default(86400),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(604800),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  throw new Error(`Invalid environment configuration: ${parsedEnv.error.message}`);
}

const DEVELOPMENT_DEFAULT_JWT_SECRET = 'change-this-development-secret-key-123';
const DEVELOPMENT_DEFAULT_ADMIN_PASSWORD = 'change-me-123';

const validateProductionSecurity = (environment: z.infer<typeof envSchema>): void => {
  if (environment.NODE_ENV !== 'production') {
    return;
  }

  const errors: string[] = [];

  if (environment.JWT_SECRET === DEVELOPMENT_DEFAULT_JWT_SECRET) {
    errors.push('JWT_SECRET must not use development default in production');
  }

  if (environment.ADMIN_SEED_PASSWORD === DEVELOPMENT_DEFAULT_ADMIN_PASSWORD) {
    errors.push('ADMIN_SEED_PASSWORD must not use development default in production');
  }

  if (environment.OAUTH2_ENABLED) {
    if (!environment.OAUTH2_CALLBACK_BASE_URL) {
      errors.push('OAUTH2_CALLBACK_BASE_URL is required when OAUTH2_ENABLED=true in production');
    }

    const hasGoogleClientId = Boolean(environment.GOOGLE_CLIENT_ID);
    const hasGoogleClientSecret = Boolean(environment.GOOGLE_CLIENT_SECRET);
    if (hasGoogleClientId !== hasGoogleClientSecret) {
      errors.push('GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must both be provided together');
    }

    const hasGithubClientId = Boolean(environment.GITHUB_CLIENT_ID);
    const hasGithubClientSecret = Boolean(environment.GITHUB_CLIENT_SECRET);
    if (hasGithubClientId !== hasGithubClientSecret) {
      errors.push('GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET must both be provided together');
    }

    const configuredProviders =
      Number(hasGoogleClientId && hasGoogleClientSecret) + Number(hasGithubClientId && hasGithubClientSecret);
    if (configuredProviders === 0) {
      errors.push('At least one OAuth2 provider must be fully configured when OAUTH2 is enabled');
    }
  }

  if (errors.length > 0) {
    throw new Error(`Invalid environment security configuration: ${errors.join('; ')}`);
  }
};

validateProductionSecurity(parsedEnv.data);

export const env = parsedEnv.data;
