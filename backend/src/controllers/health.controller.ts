import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { config } from '../utils/config';
import { logger } from '../utils/logger';

export function liveness(_req: Request, res: Response): void {
  res.status(200).json({ status: 'ok' });
}

export async function readiness(_req: Request, res: Response): Promise<void> {
  try {
    // Verify DB connectivity and that the core schema is queryable
    await prisma.$queryRaw`SELECT 1`;
    // Also verify the main tables exist by running a lightweight query
    await prisma.user.count();
    res.status(200).json({ status: 'ok', database: 'connected' });
  } catch (err) {
    logger.warn('Readiness check failed', { error: err instanceof Error ? err.message : String(err) });
    res.status(503).json({ status: 'unavailable', database: 'unreachable' });
  }
}

export function version(_req: Request, res: Response): void {
  const ref = config.imageTag || config.gitCommitSha;
  res.status(200).json({
    version: config.version,
    commit: config.gitCommitSha,
    imageTag: config.imageTag || null,
    ref,
  });
}
