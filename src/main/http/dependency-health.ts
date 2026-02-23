import { prisma } from '../../infrastructure/repositories/prisma/prisma-client.js';
import { getRedisClient } from '../../infrastructure/repositories/redis/redis-client.js';
import { env } from '../config/env.js';

export interface DependencyChecks {
  app: 'up';
  persistence: 'up' | 'down' | 'skipped';
  cache: 'up' | 'down' | 'skipped';
}

export async function getDependencyChecks(): Promise<DependencyChecks> {
  const checks: DependencyChecks = {
    app: 'up',
    persistence: 'skipped',
    cache: 'skipped',
  };

  if (env.PERSISTENCE_DRIVER === 'prisma') {
    try {
      await prisma.$queryRaw`SELECT 1`;
      checks.persistence = 'up';
    } catch {
      checks.persistence = 'down';
    }
  }

  if (env.CACHE_DRIVER === 'redis') {
    try {
      const redisClient = getRedisClient(env.REDIS_URL);

      if (!redisClient.isOpen) {
        await redisClient.connect();
      }

      await redisClient.ping();
      checks.cache = 'up';
    } catch {
      checks.cache = 'down';
    }
  }

  return checks;
}

export function isReady(checks: DependencyChecks): boolean {
  return checks.persistence !== 'down' && checks.cache !== 'down';
}
