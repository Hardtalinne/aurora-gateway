import { hashSync } from 'bcryptjs';

import {
  LoginUseCase,
  RefreshTokenUseCase,
  ValidateTokenUseCase,
} from '../application/index.js';
import { User } from '../domain/entities/user.js';
import { InMemoryRefreshTokenRepository } from '../infrastructure/repositories/in-memory-refresh-token-repository.js';
import { InMemoryUserRepository } from '../infrastructure/repositories/in-memory-user-repository.js';
import { BcryptHashService } from '../infrastructure/security/bcrypt-hash-service.js';
import { JwtTokenService } from '../infrastructure/security/jwt-token-service.js';
import { env } from './config/env.js';

export interface AppContainer {
  loginUseCase: LoginUseCase;
  refreshTokenUseCase: RefreshTokenUseCase;
  validateTokenUseCase: ValidateTokenUseCase;
}

export function createContainer(): AppContainer {
  const defaultAdminUser = User.create({
    email: 'admin@aurora.local',
    passwordHash: hashSync('change-me-123', 12),
    roles: ['admin'],
  });

  const userRepository = new InMemoryUserRepository([defaultAdminUser]);
  const refreshTokenRepository = new InMemoryRefreshTokenRepository();
  const hashService = new BcryptHashService();
  const tokenService = new JwtTokenService(
    env.JWT_SECRET,
    env.ACCESS_TOKEN_TTL_SECONDS,
    env.REFRESH_TOKEN_TTL_SECONDS,
  );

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

  const validateTokenUseCase = new ValidateTokenUseCase(tokenService);

  return {
    loginUseCase,
    refreshTokenUseCase,
    validateTokenUseCase,
  };
}
