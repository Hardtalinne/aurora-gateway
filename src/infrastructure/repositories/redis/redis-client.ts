import { createClient } from 'redis';

export type RedisClient = ReturnType<typeof createClient>;

const globalForRedis = globalThis as typeof globalThis & {
  redisClient?: RedisClient;
};

export function getRedisClient(url: string): RedisClient {
  const existingClient = globalForRedis.redisClient;

  if (existingClient) {
    return existingClient;
  }

  const client = createClient({ url });

  globalForRedis.redisClient = client;

  return client;
}
