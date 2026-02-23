import { randomUUID } from 'node:crypto';

import type { RequestHandler } from 'express';

const CORRELATION_ID_HEADER = 'x-correlation-id';

export const correlationIdMiddleware: RequestHandler = (request, response, next) => {
  const incomingCorrelationId = request.header(CORRELATION_ID_HEADER);
  const correlationId = incomingCorrelationId && incomingCorrelationId.trim().length > 0
    ? incomingCorrelationId
    : randomUUID();

  response.setHeader(CORRELATION_ID_HEADER, correlationId);
  response.locals.correlationId = correlationId;

  next();
};
