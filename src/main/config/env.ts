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

export const env = parsedEnv.data;
