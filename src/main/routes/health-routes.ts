import { Router } from 'express';

import { getDependencyChecks, isReady } from '../http/dependency-health.js';

export const healthRoutes = Router();

healthRoutes.get('/health', (_request, response) => {
  response.status(200).json({ status: 'ok', service: 'aurora-gateway' });
});

healthRoutes.get('/ready', async (_request, response) => {
  const checks = await getDependencyChecks();
  const ready = isReady(checks);

  response.status(ready ? 200 : 503).json({
    status: ready ? 'ready' : 'not_ready',
    checks,
  });
});
