import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../middleware/authenticate';
import { requireRole } from '../middleware/requireRole';
import {
  createTicketHandler,
  listTicketsHandler,
  getTicketHandler,
  updateStatusHandler,
  deleteTicketHandler,
} from '../controllers/ticket.controller';

const router = Router();

// All ticket routes require authentication.
router.use(authenticate);

// POST /tickets — Requesters only.
router.post('/', requireRole(Role.REQUESTER), createTicketHandler);

// GET /tickets — Both roles (filtered by role in service).
router.get('/', listTicketsHandler);

// DELETE /tickets/:id — Requesters only.
router.delete('/:id', requireRole(Role.REQUESTER), deleteTicketHandler);

// GET /tickets/:id — Both roles (permission check in service).
router.get('/:id', getTicketHandler);

// PATCH /tickets/:id/status — Agents only.
router.patch('/:id/status', requireRole(Role.AGENT), updateStatusHandler);

export default router;