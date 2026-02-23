import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';

import { ApplicationError } from '../application/errors/application-error.js';
import type { AppContainer } from './container.js';
import { createContainer } from './container.js';
import { env } from './config/env.js';
import { correlationIdMiddleware } from './http/correlation-id-middleware.js';
import { httpMetricsMiddleware, metricsHandler, recordAuthErrorCodeMetric } from './http/http-metrics.js';
import { createGlobalRateLimit } from './http/security-middleware.js';
import { openApiDocument } from './http/openapi.js';
import { healthRoutes } from './routes/health-routes.js';
import { createV1Routes } from './routes/v1-routes.js';

export function createApp(container: AppContainer = createContainer()) {
  const app = express();
  const allowedOrigins = env.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }

        callback(new ApplicationError('Origin not allowed by CORS', 'CORS_ORIGIN_DENIED', 403));
      },
    }),
  );
  app.use(compression());
  app.use(createGlobalRateLimit());
  app.use(express.json({ limit: '1mb' }));
  app.use(correlationIdMiddleware);

  if (env.METRICS_ENABLED) {
    app.use(httpMetricsMiddleware);
  }

  app.use(
    pinoHttp({
      level: env.LOG_LEVEL,
      genReqId: (request, response) => {
        const requestId = response.locals.requestId as string | undefined;

        return requestId ?? request.headers['x-request-id'] ?? response.locals.correlationId;
      },
      customProps: (_request, response) => ({
        correlationId: response.locals.correlationId,
        requestId: response.locals.requestId,
      }),
      transport:
        env.NODE_ENV === 'development'
          ? {
            target: 'pino-pretty',
            options: {
              colorize: true,
              translateTime: 'SYS:standard',
              ignore: 'pid,hostname',
            },
          }
          : undefined,
    }),
  );

  app.get('/.well-known/jwks.json', async (_request, response, next) => {
    try {
      const jwks = await container.getJwksUseCase.execute();
      response.status(200).json(jwks);
    } catch (error) {
      next(error);
    }
  });

  app.get('/openapi.json', (_request, response) => {
    response.status(200).json(openApiDocument);
  });

  if (env.METRICS_ENABLED) {
    app.get('/metrics', metricsHandler);
  }

  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

  app.use(healthRoutes);
  app.use('/v1', createV1Routes(container));

  app.use((_request, response) => {
    response.status(404).json({
      error: 'Not Found',
      message: 'Route not found',
    });
  });

  app.use((error: Error, request: express.Request, response: express.Response, _next: express.NextFunction) => {
    if (error instanceof ApplicationError) {
      if (env.METRICS_ENABLED && request.path.startsWith('/v1/auth/')) {
        const route = `${request.baseUrl ?? ''}${request.route?.path ? String(request.route.path) : request.path}`;

        recordAuthErrorCodeMetric(error.code, route, error.statusCode);
      }

      response.status(error.statusCode).json({
        error: error.code,
        message: error.message,
      });

      return;
    }

    response.status(500).json({
      error: 'Internal Server Error',
      message: env.NODE_ENV === 'development' ? error.message : 'Unexpected error',
    });
  });

  return app;
}
