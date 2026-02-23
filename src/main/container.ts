import { hashSync } from 'bcryptjs';

import {
  GetJwksUseCase,
  LoginUseCase,
  OAuth2CallbackUseCase,
  RefreshTokenUseCase,
  RevokeTokenUseCase,
  StartOAuth2UseCase,
  ValidateTokenUseCase,
} from '../application/index.js';
import type { OAuth2Provider, OAuth2ProviderName } from '../application/ports/oauth2-provider.js';
import { User } from '../domain/entities/user.js';
import { InMemoryRefreshTokenRepository } from '../infrastructure/repositories/in-memory-refresh-token-repository.js';
import { InMemoryOAuth2StateStore } from '../infrastructure/repositories/in-memory-oauth2-state-store.js';
import { InMemoryOAuth2IdentityRepository } from '../infrastructure/repositories/in-memory-oauth2-identity-repository.js';
import { InMemoryUserRepository } from '../infrastructure/repositories/in-memory-user-repository.js';
import { InMemoryAccessTokenBlocklistStore } from '../infrastructure/repositories/in-memory-access-token-blocklist-store.js';
import { GitHubOAuth2Provider } from '../infrastructure/oauth2/github-oauth2-provider.js';
import { GoogleOAuth2Provider } from '../infrastructure/oauth2/google-oauth2-provider.js';
import { prisma } from '../infrastructure/repositories/prisma/prisma-client.js';
import { PrismaRefreshTokenRepository } from '../infrastructure/repositories/prisma/prisma-refresh-token-repository.js';
import { PrismaOAuth2IdentityRepository } from '../infrastructure/repositories/prisma/prisma-oauth2-identity-repository.js';
import { PrismaUserRepository } from '../infrastructure/repositories/prisma/prisma-user-repository.js';
import { RedisAccessTokenBlocklistStore } from '../infrastructure/repositories/redis/redis-access-token-blocklist-store.js';
import { getRedisClient } from '../infrastructure/repositories/redis/redis-client.js';
import { BcryptHashService } from '../infrastructure/security/bcrypt-hash-service.js';
import { JwtTokenService } from '../infrastructure/security/jwt-token-service.js';
import { env } from './config/env.js';

export interface AppContainer {
  getJwksUseCase: GetJwksUseCase;
  loginUseCase: LoginUseCase;
  oauth2CallbackUseCase: OAuth2CallbackUseCase;
  startOAuth2UseCase: StartOAuth2UseCase;
  revokeTokenUseCase: RevokeTokenUseCase;
  refreshTokenUseCase: RefreshTokenUseCase;
  validateTokenUseCase: ValidateTokenUseCase;
}

export interface CreateContainerOptions {
  oauth2Providers?: ReadonlyMap<OAuth2ProviderName, OAuth2Provider>;
}

function buildOAuth2Providers(): ReadonlyMap<OAuth2ProviderName, OAuth2Provider> {
  const providers = new Map<OAuth2ProviderName, OAuth2Provider>();

  if (!env.OAUTH2_ENABLED) {
    return providers;
  }

  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    providers.set('google', new GoogleOAuth2Provider({
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    }));
  }

  if (env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET) {
    providers.set('github', new GitHubOAuth2Provider({
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
    }));
  }

  return providers;
}

export function createContainer(options: CreateContainerOptions = {}): AppContainer {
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

  const oauth2IdentityRepository = usePrismaPersistence
    ? new PrismaOAuth2IdentityRepository(prisma)
    : new InMemoryOAuth2IdentityRepository();

  const accessTokenBlocklistStore = useRedisCache
    ? new RedisAccessTokenBlocklistStore(getRedisClient(env.REDIS_URL))
    : new InMemoryAccessTokenBlocklistStore();

  const hashService = new BcryptHashService();
  const tokenService = new JwtTokenService(
    env.ACCESS_TOKEN_TTL_SECONDS,
    env.REFRESH_TOKEN_TTL_SECONDS,
    env.JWT_KEY_ROTATION_INTERVAL_SECONDS,
  );
  const oauth2Providers = options.oauth2Providers ?? buildOAuth2Providers();
  const oauth2StateStore = new InMemoryOAuth2StateStore();
  const oauth2CallbackBaseUrl = env.OAUTH2_CALLBACK_BASE_URL ?? `http://localhost:${env.PORT}`;
  const oauth2RedirectAllowlist = env.OAUTH2_REDIRECT_ALLOWLIST
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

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
  const startOAuth2UseCase = new StartOAuth2UseCase(
    oauth2Providers,
    oauth2StateStore,
    oauth2CallbackBaseUrl,
    oauth2RedirectAllowlist,
  );
  const oauth2CallbackUseCase = new OAuth2CallbackUseCase(
    oauth2Providers,
    oauth2StateStore,
    userRepository,
    oauth2IdentityRepository,
    refreshTokenRepository,
    tokenService,
    hashService,
    env.REFRESH_TOKEN_TTL_SECONDS,
    oauth2CallbackBaseUrl,
    oauth2RedirectAllowlist,
  );

  return {
    getJwksUseCase,
    loginUseCase,
    oauth2CallbackUseCase,
    startOAuth2UseCase,
    revokeTokenUseCase,
    refreshTokenUseCase,
    validateTokenUseCase,
  };
}
