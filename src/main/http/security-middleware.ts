import rateLimit from 'express-rate-limit';
import type { RequestHandler } from 'express';

import { ApplicationError } from '../../application/errors/application-error.js';
import type { ValidatedAccessToken } from '../../application/ports/token-service.js';
import type { AppContainer } from '../container.js';
import { env } from '../config/env.js';

export interface AuthenticatedLocals {
  auth: ValidatedAccessToken;
}

export function createGlobalRateLimit(): RequestHandler {
  return rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    limit: env.RATE_LIMIT_MAX_REQUESTS,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      error: 'TOO_MANY_REQUESTS',
      message: 'Too many requests, please try again later.',
    },
  });
}

export function createAuthRateLimit(): RequestHandler {
  return rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    limit: env.AUTH_RATE_LIMIT_MAX_REQUESTS,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      error: 'TOO_MANY_REQUESTS',
      message: 'Too many authentication attempts, please try again later.',
    },
  });
}

export function createAuthGuard(container: AppContainer): RequestHandler {
  return async (request, response, next) => {
    try {
      const authorizationHeader = request.header('authorization');
      const accessToken = authorizationHeader?.startsWith('Bearer ')
        ? authorizationHeader.replace('Bearer ', '')
        : '';

      if (!accessToken) {
        throw new ApplicationError('Authentication token is required', 'UNAUTHORIZED', 401);
      }

      const claims = await container.validateTokenUseCase.execute({ accessToken });

      response.locals.auth = claims;
      next();
    } catch {
      next(new ApplicationError('Invalid or expired token', 'UNAUTHORIZED', 401));
    }
  };
}

export function createRoleGuard(requiredRoles: string[]): RequestHandler {
  return (request, response, next) => {
    const claims = response.locals.auth as ValidatedAccessToken | undefined;

    if (!claims) {
      next(new ApplicationError('Authentication context not found', 'UNAUTHORIZED', 401));
      return;
    }

    const hasRole = requiredRoles.some((role) => claims.roles.includes(role));

    if (!hasRole) {
      next(new ApplicationError('Insufficient permissions', 'FORBIDDEN', 403));
      return;
    }

    next();
  };
}
