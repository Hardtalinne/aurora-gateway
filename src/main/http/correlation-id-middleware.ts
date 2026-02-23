import { randomUUID } from 'node:crypto';

import type { RequestHandler } from 'express';

const CORRELATION_ID_HEADER = 'x-correlation-id';
const REQUEST_ID_HEADER = 'x-request-id';

function resolveHeaderValue(value: string | undefined): string | undefined {
  if (!value) {
    return undefined;
  }

  const trimmedValue = value.trim();

  return trimmedValue.length > 0 ? trimmedValue : undefined;
}

export const correlationIdMiddleware: RequestHandler = (request, response, next) => {
  const incomingCorrelationId = resolveHeaderValue(request.header(CORRELATION_ID_HEADER));
  const incomingRequestId = resolveHeaderValue(request.header(REQUEST_ID_HEADER));

  const correlationId = incomingCorrelationId ?? incomingRequestId ?? randomUUID();
  const requestId = incomingRequestId ?? correlationId;

  response.setHeader(CORRELATION_ID_HEADER, correlationId);
  response.setHeader(REQUEST_ID_HEADER, requestId);

  request.headers[CORRELATION_ID_HEADER] = correlationId;
  request.headers[REQUEST_ID_HEADER] = requestId;

  response.locals.correlationId = correlationId;
  response.locals.requestId = requestId;

  next();
};
