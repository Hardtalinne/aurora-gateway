import { createServer } from 'node:http';

import { hash } from 'bcryptjs';

import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from '../infrastructure/repositories/prisma/prisma-client.js';
import { getRedisClient } from '../infrastructure/repositories/redis/redis-client.js';
import { shutdownTelemetry, startTelemetry } from '../infrastructure/telemetry/otel.js';

async function ensureDefaultAdminUser(): Promise<void> {
  if (env.PERSISTENCE_DRIVER !== 'prisma') {
    return;
  }

  const existingAdmin = await prisma.user.findUnique({
    where: { email: env.ADMIN_SEED_EMAIL },
  });

  if (existingAdmin) {
    return;
  }

  const passwordHash = await hash(env.ADMIN_SEED_PASSWORD, 12);

  await prisma.user.create({
    data: {
      email: env.ADMIN_SEED_EMAIL,
      passwordHash,
      roles: ['admin'],
    },
  });
}

await startTelemetry();
await ensureDefaultAdminUser();

const app = createApp();
const server = createServer(app);

server.listen(env.PORT, () => {
  console.log(`${env.APP_NAME} listening on port ${env.PORT}`);
});

const shutdown = () => {
  server.close((error) => {
    void (async () => {
      if (error) {
        console.error('Graceful shutdown failed', error);
        process.exitCode = 1;
        return;
      }

      if (env.PERSISTENCE_DRIVER === 'prisma') {
        await prisma.$disconnect();
      }

      if (env.CACHE_DRIVER === 'redis') {
        const redisClient = getRedisClient(env.REDIS_URL);

        if (redisClient.isOpen) {
          await redisClient.quit();
        }
      }

      await shutdownTelemetry();

      process.exitCode = 0;
    })();
  });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
