import express from 'express';
import authRoutes from './routes/auth.routes';
import ticketRoutes from './routes/ticket.routes';
import healthRoutes from './routes/health.routes';
import { version } from './controllers/health.controller';
import { errorHandler } from './middleware/errorHandler';
import { logger } from './utils/logger';

const app = express();

// CORS — allow the Vite dev server and any same-origin production request.
// The allowed origin is read from the environment so it can be tightened in
// production without touching code.
const allowedOrigin = process.env.FRONTEND_URL || 'http://localhost:5173';
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

app.use(express.json());

// Request logging (skip in test)
if (process.env.NODE_ENV !== 'test') {
  app.use((req, _res, next) => {
    logger.info(`${req.method} ${req.path}`);
    next();
  });
}

// Routes
app.use('/auth', authRoutes);
app.use('/tickets', ticketRoutes);
app.use('/health', healthRoutes);
app.get('/version', version);

// 404 for unmatched routes
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Centralized error handler (must be last)
app.use(errorHandler);

export default app;
