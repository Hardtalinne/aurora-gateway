import { diag, DiagConsoleLogger, DiagLogLevel } from '@opentelemetry/api';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { ExpressInstrumentation } from '@opentelemetry/instrumentation-express';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { NodeSDK } from '@opentelemetry/sdk-node';

import { env } from '../../main/config/env.js';

let sdk: NodeSDK | null = null;

function buildTraceExporter(): OTLPTraceExporter {
  if (env.OTEL_EXPORTER_OTLP_ENDPOINT) {
    return new OTLPTraceExporter({
      url: env.OTEL_EXPORTER_OTLP_ENDPOINT,
    });
  }

  return new OTLPTraceExporter();
}

export async function startTelemetry(): Promise<void> {
  if (!env.OTEL_ENABLED) {
    return;
  }

  if (sdk) {
    return;
  }

  diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.ERROR);

  sdk = new NodeSDK({
    serviceName: env.APP_NAME,
    traceExporter: buildTraceExporter(),
    instrumentations: [new HttpInstrumentation(), new ExpressInstrumentation()],
  });

  await sdk.start();
}

export async function shutdownTelemetry(): Promise<void> {
  if (!sdk) {
    return;
  }

  await sdk.shutdown();
  sdk = null;
}
