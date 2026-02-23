import { Router } from 'express';

import type { AppContainer } from '../container.js';
import { createAuthRoutes } from './auth-routes.js';

export function createV1Routes(container: AppContainer): Router {
  const v1Routes = Router();

  v1Routes.get('/', (_request, response) => {
    response.status(200).json({
      message: 'aurora-gateway API v1',
    });
  });

  v1Routes.use(createAuthRoutes(container));

  return v1Routes;
}
