import type { RequestHandler } from 'express';
import {
  Counter,
  Histogram,
  Registry,
  collectDefaultMetrics,
} from 'prom-client';

import { env } from '../config/env.js';

const registry = new Registry();

collectDefaultMetrics({
  register: registry,
  prefix: env.METRICS_PREFIX,
});

const requestsTotal = new Counter({
  name: `${env.METRICS_PREFIX}http_requests_total`,
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'] as const,
  registers: [registry],
});

const requestDurationSeconds = new Histogram({
  name: `${env.METRICS_PREFIX}http_request_duration_seconds`,
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status_code'] as const,
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.3, 0.5, 1, 2, 5],
  registers: [registry],
});

const authErrorCodesTotal = new Counter({
  name: `${env.METRICS_PREFIX}auth_error_codes_total`,
  help: 'Total de erros de autenticação por código de aplicação',
  labelNames: ['code', 'route', 'status_code'] as const,
  registers: [registry],
});

function getRouteLabel(request: Parameters<RequestHandler>[0]): string {
  const baseUrl = request.baseUrl ?? '';

  if (request.route?.path) {
    return `${baseUrl}${String(request.route.path)}`;
  }

  return `${baseUrl}${request.path || 'unknown'}`;
}

export function recordAuthErrorCodeMetric(code: string, route: string, statusCode: number): void {
  authErrorCodesTotal.inc({
    code,
    route,
    status_code: String(statusCode),
  });
}

export const httpMetricsMiddleware: RequestHandler = (request, response, next) => {
  const start = process.hrtime.bigint();

  response.on('finish', () => {
    const route = getRouteLabel(request);
    const statusCode = String(response.statusCode);
    const durationSeconds = Number(process.hrtime.bigint() - start) / 1_000_000_000;

    requestsTotal.inc({
      method: request.method,
      route,
      status_code: statusCode,
    });

    requestDurationSeconds.observe(
      {
        method: request.method,
        route,
        status_code: statusCode,
      },
      durationSeconds,
    );
  });

  next();
};

export const metricsHandler: RequestHandler = async (_request, response, next) => {
  try {
    response.setHeader('content-type', registry.contentType);
    response.status(200).send(await registry.metrics());
  } catch (error) {
    next(error);
  }
};
