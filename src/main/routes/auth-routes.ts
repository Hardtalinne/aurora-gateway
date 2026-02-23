import { Router } from 'express';

import { ApplicationError } from '../../application/errors/application-error.js';
import type { OAuth2ProviderName } from '../../application/ports/oauth2-provider.js';
import { createAuthGuard, createAuthRateLimit } from '../http/security-middleware.js';
import type { AppContainer } from '../container.js';

const SUPPORTED_OAUTH2_PROVIDERS: OAuth2ProviderName[] = ['google', 'github'];

function parseOAuth2Provider(rawProvider: unknown): OAuth2ProviderName {
  if (typeof rawProvider !== 'string') {
    throw new ApplicationError('Unsupported OAuth2 provider', 'UNSUPPORTED_OAUTH2_PROVIDER', 400);
  }

  if (SUPPORTED_OAUTH2_PROVIDERS.includes(rawProvider as OAuth2ProviderName)) {
    return rawProvider as OAuth2ProviderName;
  }

  throw new ApplicationError('Unsupported OAuth2 provider', 'UNSUPPORTED_OAUTH2_PROVIDER', 400);
}

export function createAuthRoutes(container: AppContainer): Router {
  const authRoutes = Router();
  const authRateLimit = createAuthRateLimit();
  const authGuard = createAuthGuard(container);

  authRoutes.post('/auth/login', authRateLimit, async (request, response, next) => {
    try {
      const { email, password } = request.body as { email?: string; password?: string };
      const clientIp = request.ip ?? 'unknown-ip';
      const userAgent = request.header('user-agent') ?? 'unknown-ua';

      if (!email || !password) {
        throw new ApplicationError('Email and password are required', 'INVALID_LOGIN_INPUT', 400);
      }

      const result = await container.loginUseCase.execute({ email, password, clientIp, userAgent });

      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  authRoutes.post('/auth/refresh', authRateLimit, async (request, response, next) => {
    try {
      const { refreshToken } = request.body as { refreshToken?: string };
      const clientIp = request.ip ?? 'unknown-ip';
      const userAgent = request.header('user-agent') ?? 'unknown-ua';

      if (!refreshToken) {
        throw new ApplicationError('Refresh token is required', 'INVALID_REFRESH_INPUT', 400);
      }

      const result = await container.refreshTokenUseCase.execute({ refreshToken, clientIp, userAgent });

      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  authRoutes.post('/auth/revoke', authGuard, async (request, response, next) => {
    try {
      const { refreshToken } = request.body as { refreshToken?: string };
      const claims = response.locals.auth as { jti?: string; exp?: number };

      if (!refreshToken) {
        throw new ApplicationError('Refresh token is required', 'INVALID_REVOKE_INPUT', 400);
      }

      if (!claims?.jti || !claims?.exp) {
        throw new ApplicationError('Authentication claims are required', 'INVALID_REVOKE_INPUT', 400);
      }

      await container.revokeTokenUseCase.execute({
        refreshToken,
        accessTokenJti: claims.jti,
        accessTokenExpiresAt: claims.exp,
      });

      response.status(204).send();
    } catch (error) {
      next(error);
    }
  });

  authRoutes.get('/auth/validate', async (request, response, next) => {
    try {
      const authorizationHeader = request.header('authorization');
      const accessToken = authorizationHeader?.startsWith('Bearer ')
        ? authorizationHeader.replace('Bearer ', '')
        : '';

      const claims = await container.validateTokenUseCase.execute({ accessToken });

      response.status(200).json(claims);
    } catch (error) {
      next(error);
    }
  });

  authRoutes.get('/auth/me', authGuard, (request, response) => {
    response.status(200).json(response.locals.auth);
  });

  authRoutes.get('/auth/oauth2/:provider', authRateLimit, async (request, response, next) => {
    try {
      const provider = parseOAuth2Provider(request.params.provider);
      const result = await container.startOAuth2UseCase.execute({ provider });

      response.redirect(302, result.authorizationUrl);
    } catch (error) {
      next(error);
    }
  });

  authRoutes.get('/auth/oauth2/:provider/callback', authRateLimit, async (request, response, next) => {
    try {
      const provider = parseOAuth2Provider(request.params.provider);
      const code = request.query.code;
      const state = request.query.state;
      const clientIp = request.ip ?? 'unknown-ip';
      const userAgent = request.header('user-agent') ?? 'unknown-ua';

      if (typeof code !== 'string' || typeof state !== 'string' || !code || !state) {
        throw new ApplicationError('Code and state are required', 'INVALID_OAUTH2_CALLBACK_INPUT', 400);
      }

      const result = await container.oauth2CallbackUseCase.execute({
        provider,
        code,
        state,
        clientIp,
        userAgent,
      });

      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  return authRoutes;
}
