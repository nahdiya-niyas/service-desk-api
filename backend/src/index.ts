import 'dotenv/config';
import app from './app';
import { config } from './utils/config';
import { logger } from './utils/logger';
import prisma from './utils/prisma';

const server = app.listen(config.port, () => {
  logger.info(`Service Desk API running on port ${config.port} (${config.nodeEnv})`);
});

// Graceful shutdown
async function shutdown(signal: string) {
  logger.info(`Received ${signal}, shutting down gracefully`);
  server.close(async () => {
    await prisma.$disconnect();
    logger.info('Server closed');
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
