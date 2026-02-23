import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';

import { ApplicationError } from '../application/errors/application-error.js';
import type { AppContainer } from './container.js';
import { createContainer } from './container.js';
import { env } from './config/env.js';
import { healthRoutes } from './routes/health-routes.js';
import { createV1Routes } from './routes/v1-routes.js';

export function createApp(container: AppContainer = createContainer()) {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors());
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(
    pinoHttp({
      level: env.LOG_LEVEL,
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

  app.use(healthRoutes);
  app.use('/v1', createV1Routes(container));

  app.use((_request, response) => {
    response.status(404).json({
      error: 'Not Found',
      message: 'Route not found',
    });
  });

  app.use((error: Error, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
    if (error instanceof ApplicationError) {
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
