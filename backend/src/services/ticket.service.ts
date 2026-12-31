
import { Role, TicketStatus } from '@prisma/client';
import prisma from '../utils/prisma';
import { AppError } from '../middleware/errorHandler';
import { JwtPayload } from '../types';

// Valid status transitions
const TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  [TicketStatus.OPEN]: [TicketStatus.IN_PROGRESS],
  [TicketStatus.IN_PROGRESS]: [TicketStatus.RESOLVED],
  [TicketStatus.RESOLVED]: [],
};

const ACTIVE_STATUSES = [
  TicketStatus.OPEN,
  TicketStatus.IN_PROGRESS,
];

const ticketSelect = {
  id: true,
  title: true,
  description: true,
  priority: true,
  status: true,
  ownerId: true,
  assignedAgentId: true,
  createdAt: true,
  updatedAt: true,
  owner: {
    select: { id: true, name: true, email: true },
  },
  assignedAgent: {
    select: { id: true, name: true, email: true },
  },
  events: {
    select: {
      id: true,
      previousStatus: true,
      newStatus: true,
      createdAt: true,
      actor: {
        select: { id: true, name: true, email: true },
      },
    },
    orderBy: { createdAt: 'asc' as const },
  },
};

export async function createTicket(
  actor: JwtPayload,
  data: { title: string; description: string; priority: string },
) {
  return prisma.$transaction(async (tx) => {
    // Find agents and their active ticket workloads.
    const agents = await tx.user.findMany({
      where: { role: Role.AGENT },
      select: {
        id: true,
        assignedTickets: {
          where: {
            status: { in: ACTIVE_STATUSES },
          },
          select: { createdAt: true },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        _count: {
          select: {
            assignedTickets: {
              where: {
                status: { in: ACTIVE_STATUSES },
              },
            },
          },
        },
      },
    });

    if (agents.length === 0) {
      throw new AppError(
        503,
        'No agents are currently available to receive tickets',
      );
    }

    // Lowest active workload first.
    // If workloads tie, choose the agent assigned least recently.
    // Agents who have never received a ticket are prioritised.
    agents.sort((a, b) => {
      const workloadDifference =
        a._count.assignedTickets - b._count.assignedTickets;

      if (workloadDifference !== 0) {
        return workloadDifference;
      }

      const aLastAssigned = a.assignedTickets[0]?.createdAt;
      const bLastAssigned = b.assignedTickets[0]?.createdAt;

      if (!aLastAssigned && !bLastAssigned) {
        return a.id.localeCompare(b.id);
      }

      if (!aLastAssigned) return -1;
      if (!bLastAssigned) return 1;

      return aLastAssigned.getTime() - bLastAssigned.getTime();
    });

    const assignedAgentId = agents[0].id;

    // Create the ticket with its automatically selected agent.
    return tx.ticket.create({
      data: {
        title: data.title,
        description: data.description,
        priority: data.priority as any,
        status: TicketStatus.OPEN,
        ownerId: actor.sub,
        assignedAgentId,
      },
      select: ticketSelect,
    });
  });
}

export async function listTickets(actor: JwtPayload) {
  if (actor.role === Role.REQUESTER) {
    return prisma.ticket.findMany({
      where: { ownerId: actor.sub },
      select: ticketSelect,
      orderBy: { createdAt: 'desc' },
    });
  }

  // AGENT: only their assigned tickets
  return prisma.ticket.findMany({
    where: { assignedAgentId: actor.sub },
    select: ticketSelect,
    orderBy: { createdAt: 'desc' },
  });
}

export async function getTicket(actor: JwtPayload, ticketId: string) {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    select: ticketSelect,
  });

  if (!ticket) {
    throw new AppError(404, 'Ticket not found');
  }

  if (actor.role === Role.REQUESTER && ticket.ownerId !== actor.sub) {
    throw new AppError(403, 'Access denied');
  }

  if (actor.role === Role.AGENT && ticket.assignedAgentId !== actor.sub) {
    throw new AppError(403, 'Access denied');
  }

  return ticket;
}

export async function updateTicketStatus(
  actor: JwtPayload,
  ticketId: string,
  newStatus: TicketStatus,
) {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
  });

  if (!ticket) {
    throw new AppError(404, 'Ticket not found');
  }

  if (ticket.assignedAgentId !== actor.sub) {
    throw new AppError(403, 'Access denied');
  }

  const allowed = TRANSITIONS[ticket.status];

  if (!allowed.includes(newStatus)) {
    throw new AppError(
      422,
      `Cannot transition from ${ticket.status} to ${newStatus}. Allowed: ${allowed.join(', ') || 'none'}`,
    );
  }

  const [updated] = await prisma.$transaction([
    prisma.ticket.update({
      where: { id: ticketId },
      data: { status: newStatus },
      select: ticketSelect,
    }),
    prisma.ticketEvent.create({
      data: {
        ticketId,
        actorId: actor.sub,
        previousStatus: ticket.status,
        newStatus,
      },
    }),
  ]);

  return updated;
}

export async function deleteTicket(actor: JwtPayload, ticketId: string) {
  // Only requesters are allowed to delete tickets.
  if (actor.role !== Role.REQUESTER) {
    throw new AppError(403, 'Only requesters can delete tickets');
  }

  return prisma.$transaction(async (tx) => {
    const ticket = await tx.ticket.findUnique({
      where: { id: ticketId },
      select: {
        id: true,
        ownerId: true,
        status: true,
      },
    });

    if (!ticket) {
      throw new AppError(404, 'Ticket not found');
    }

    if (ticket.ownerId !== actor.sub) {
      throw new AppError(403, 'You can only delete your own tickets');
    }

    if (ticket.status !== TicketStatus.OPEN) {
      throw new AppError(422, 'Only open tickets can be deleted');
    }

    // Remove related audit events to satisfy the foreign-key constraint.
    await tx.ticketEvent.deleteMany({
      where: { ticketId },
    });

    await tx.ticket.delete({
      where: { id: ticketId },
    });
  });
}
