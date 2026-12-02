import app from './app.js';
import { connectDatabase, sequelize } from './config/database.js';
import { env } from './config/env.js';
import './models/index.js';
import { logger } from './utils/logger.js';

async function start() {
  await connectDatabase();

  const server = app.listen(env.port, () => {
    logger.info(`Server running on ${env.baseUrl} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    logger.info(`${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      await sequelize.close();
      logger.info('Shutdown complete');
      process.exit(0);
    });
    // Force exit if connections refuse to close.
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', {
    reason: reason instanceof Error ? reason.stack : String(reason),
  });
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', { error: error.stack });
  process.exit(1);
});

start().catch((error) => {
  logger.error('Failed to start the server', { error: error.stack });
  process.exit(1);
});
