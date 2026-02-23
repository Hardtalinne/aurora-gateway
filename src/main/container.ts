import { hashSync } from 'bcryptjs';

import {
  GetJwksUseCase,
  LoginUseCase,
  RefreshTokenUseCase,
  RevokeTokenUseCase,
  ValidateTokenUseCase,
} from '../application/index.js';
import { User } from '../domain/entities/user.js';
import { InMemoryRefreshTokenRepository } from '../infrastructure/repositories/in-memory-refresh-token-repository.js';
import { InMemoryUserRepository } from '../infrastructure/repositories/in-memory-user-repository.js';
import { InMemoryAccessTokenBlocklistStore } from '../infrastructure/repositories/in-memory-access-token-blocklist-store.js';
import { prisma } from '../infrastructure/repositories/prisma/prisma-client.js';
import { PrismaRefreshTokenRepository } from '../infrastructure/repositories/prisma/prisma-refresh-token-repository.js';
import { PrismaUserRepository } from '../infrastructure/repositories/prisma/prisma-user-repository.js';
import { RedisAccessTokenBlocklistStore } from '../infrastructure/repositories/redis/redis-access-token-blocklist-store.js';
import { getRedisClient } from '../infrastructure/repositories/redis/redis-client.js';
import { BcryptHashService } from '../infrastructure/security/bcrypt-hash-service.js';
import { JwtTokenService } from '../infrastructure/security/jwt-token-service.js';
import { env } from './config/env.js';

export interface AppContainer {
  getJwksUseCase: GetJwksUseCase;
  loginUseCase: LoginUseCase;
  revokeTokenUseCase: RevokeTokenUseCase;
  refreshTokenUseCase: RefreshTokenUseCase;
  validateTokenUseCase: ValidateTokenUseCase;
}

export function createContainer(): AppContainer {
  const usePrismaPersistence = env.PERSISTENCE_DRIVER === 'prisma';
  const useRedisCache = env.CACHE_DRIVER === 'redis';

  const defaultAdminUser = User.create({
    email: 'admin@aurora.local',
    passwordHash: hashSync('change-me-123', 12),
    roles: ['admin'],
  });

  const userRepository = usePrismaPersistence
    ? new PrismaUserRepository(prisma)
    : new InMemoryUserRepository([defaultAdminUser]);

  const refreshTokenRepository = usePrismaPersistence
    ? new PrismaRefreshTokenRepository(prisma)
    : new InMemoryRefreshTokenRepository();

  const accessTokenBlocklistStore = useRedisCache
    ? new RedisAccessTokenBlocklistStore(getRedisClient(env.REDIS_URL))
    : new InMemoryAccessTokenBlocklistStore();

  const hashService = new BcryptHashService();
  const tokenService = new JwtTokenService(env.ACCESS_TOKEN_TTL_SECONDS, env.REFRESH_TOKEN_TTL_SECONDS);

  const loginUseCase = new LoginUseCase(
    userRepository,
    refreshTokenRepository,
    hashService,
    tokenService,
    env.REFRESH_TOKEN_TTL_SECONDS,
  );

  const refreshTokenUseCase = new RefreshTokenUseCase(
    userRepository,
    refreshTokenRepository,
    tokenService,
    env.REFRESH_TOKEN_TTL_SECONDS,
  );

  const revokeTokenUseCase = new RevokeTokenUseCase(refreshTokenRepository, accessTokenBlocklistStore);

  const validateTokenUseCase = new ValidateTokenUseCase(tokenService, accessTokenBlocklistStore);
  const getJwksUseCase = new GetJwksUseCase(tokenService);

  return {
    getJwksUseCase,
    loginUseCase,
    revokeTokenUseCase,
    refreshTokenUseCase,
    validateTokenUseCase,
  };
}
