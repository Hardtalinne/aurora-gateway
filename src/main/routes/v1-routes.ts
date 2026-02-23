import { Router } from 'express';

import type { AppContainer } from '../container.js';
import { createAuthGuard, createRoleGuard } from '../http/security-middleware.js';
import { createAuthRoutes } from './auth-routes.js';

export function createV1Routes(container: AppContainer): Router {
  const v1Routes = Router();
  const authGuard = createAuthGuard(container);
  const adminGuard = createRoleGuard(['admin']);

  v1Routes.get('/', (_request, response) => {
    response.status(200).json({
      message: 'aurora-gateway API v1',
    });
  });

  v1Routes.use(createAuthRoutes(container));

  v1Routes.get('/admin/ping', authGuard, adminGuard, (_request, response) => {
    response.status(200).json({ status: 'ok', scope: 'admin' });
  });

  return v1Routes;
}
