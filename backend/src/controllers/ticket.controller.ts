import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { TicketStatus } from '@prisma/client';
import {
  createTicket,
  listTickets,
  getTicket,
  updateTicketStatus,
  deleteTicket,
} from '../services/ticket.service';
import { AppError } from '../middleware/errorHandler';

const createTicketSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().min(1, 'Description is required').max(5000),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH'], {
    errorMap: () => ({ message: 'Priority must be LOW, MEDIUM, or HIGH' }),
  }),
});

const updateStatusSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED'], {
    errorMap: () => ({ message: 'Status must be OPEN, IN_PROGRESS, or RESOLVED' }),
  }),
});

export async function createTicketHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required');
    const data = createTicketSchema.parse(req.body);
    const ticket = await createTicket(req.user, data);
    res.status(201).json(ticket);
  } catch (err) {
    next(err);
  }
}

export async function listTicketsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required');
    const tickets = await listTickets(req.user);
    res.status(200).json(tickets);
  } catch (err) {
    next(err);
  }
}

export async function getTicketHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required');
    const ticket = await getTicket(req.user, req.params.id);
    res.status(200).json(ticket);
  } catch (err) {
    next(err);
  }
}

export async function updateStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required');
    const { status } = updateStatusSchema.parse(req.body);
    const ticket = await updateTicketStatus(
      req.user,
      req.params.id,
      status as TicketStatus,
    );
    res.status(200).json(ticket);
  } catch (err) {
    next(err);
  }
}

export async function deleteTicketHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) throw new AppError(401, 'Authentication required');

    await deleteTicket(req.user, req.params.id);

    res.status(200).json({ message: 'Ticket deleted successfully' });
  } catch (err) {
    next(err);
  }
}