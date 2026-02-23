import { createServer } from 'node:http';

import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();
const server = createServer(app);

server.listen(env.PORT, () => {
  console.log(`${env.APP_NAME} listening on port ${env.PORT}`);
});

const shutdown = () => {
  server.close((error) => {
    if (error) {
      console.error('Graceful shutdown failed', error);
      process.exitCode = 1;
      return;
    }

    process.exitCode = 0;
  });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
