
import request from 'supertest';
import { Role, TicketStatus } from '@prisma/client';
import app from '../src/app';
import {
  requesterToken,
  requester2Token,
  agentToken,
  agent2Token,
  REQUESTER_ID,
  AGENT_ID,
  TICKET_ID,
  mockTicket,
} from './helpers';

jest.mock('../src/utils/prisma', () => ({
  __esModule: true,
  default: {
    ticket: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    ticketEvent: {
      create: jest.fn(),
    },
    user: {
      count: jest.fn().mockResolvedValue(1),
    },
    $transaction: jest.fn(),
    $queryRaw: jest.fn().mockResolvedValue([]),
    $disconnect: jest.fn(),
  },
}));

import prisma from '../src/utils/prisma';
const mockPrisma = prisma as jest.Mocked<typeof prisma>;

beforeEach(() => {
  jest.clearAllMocks();
});

// ─── Unauthenticated access ──────────────────────────────────────────────────

describe('Unauthenticated requests', () => {
  it('GET /tickets returns 401', async () => {
    const res = await request(app).get('/tickets');
    expect(res.status).toBe(401);
  });

  it('POST /tickets returns 401', async () => {
    const res = await request(app).post('/tickets').send({});
    expect(res.status).toBe(401);
  });

  it('GET /tickets/:id returns 401', async () => {
    const res = await request(app).get(`/tickets/${TICKET_ID}`);
    expect(res.status).toBe(401);
  });

  it('PATCH /tickets/:id/status returns 401', async () => {
    const res = await request(app)
      .patch(`/tickets/${TICKET_ID}/status`)
      .send({});
    expect(res.status).toBe(401);
  });
});

// ─── Ticket creation ─────────────────────────────────────────────────────────

describe('POST /tickets — requester creates a ticket', () => {
  it('creates a ticket and returns 201', async () => {
    const mockTx = {
      user: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: AGENT_ID,
            assignedTickets: [],
            _count: {
              assignedTickets: 0,
            },
          },
        ]),
      },
      ticket: {
        create: jest.fn().mockResolvedValue(mockTicket),
      },
    };

    (mockPrisma.$transaction as jest.Mock).mockImplementation(
      async (callback) => callback(mockTx),
    );

    const res = await request(app)
      .post('/tickets')
      .set('Authorization', `Bearer ${requesterToken}`)
      .send({
        title: 'Test ticket',
        description: 'A test description',
        priority: 'HIGH',
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.title).toBe('Test ticket');
    expect(mockTx.ticket.create).toHaveBeenCalled();
  });

  it('returns 400 on missing title', async () => {
    const res = await request(app)
      .post('/tickets')
      .set('Authorization', `Bearer ${requesterToken}`)
      .send({ description: 'desc', priority: 'HIGH' });

    expect(res.status).toBe(400);
  });

  it('returns 400 on invalid priority', async () => {
    const res = await request(app)
      .post('/tickets')
      .set('Authorization', `Bearer ${requesterToken}`)
      .send({ title: 'Title', description: 'desc', priority: 'URGENT' });

    expect(res.status).toBe(400);
  });

  it('returns 403 when an agent tries to create a ticket', async () => {
    const res = await request(app)
      .post('/tickets')
      .set('Authorization', `Bearer ${agentToken}`)
      .send({ title: 'Test', description: 'desc', priority: 'LOW' });

    expect(res.status).toBe(403);
  });
});

// ─── Listing tickets ─────────────────────────────────────────────────────────

describe('GET /tickets', () => {
  it('requester sees only their own tickets', async () => {
    (mockPrisma.ticket.findMany as jest.Mock).mockResolvedValue([mockTicket]);

    const res = await request(app)
      .get('/tickets')
      .set('Authorization', `Bearer ${requesterToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);

    expect(mockPrisma.ticket.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { ownerId: REQUESTER_ID } }),
    );
  });

  it('agent sees only their assigned tickets', async () => {
    (mockPrisma.ticket.findMany as jest.Mock).mockResolvedValue([mockTicket]);

    const res = await request(app)
      .get('/tickets')
      .set('Authorization', `Bearer ${agentToken}`);

    expect(res.status).toBe(200);

    expect(mockPrisma.ticket.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { assignedAgentId: AGENT_ID } }),
    );
  });
});

// ─── Viewing a single ticket ──────────────────────────────────────────────────

describe('GET /tickets/:id', () => {
  it('requester can view their own ticket', async () => {
    (mockPrisma.ticket.findUnique as jest.Mock).mockResolvedValue(mockTicket);

    const res = await request(app)
      .get(`/tickets/${TICKET_ID}`)
      .set('Authorization', `Bearer ${requesterToken}`);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(TICKET_ID);
  });

  it('requester cannot view another requester\'s ticket', async () => {
    (mockPrisma.ticket.findUnique as jest.Mock).mockResolvedValue(mockTicket);

    const res = await request(app)
      .get(`/tickets/${TICKET_ID}`)
      .set('Authorization', `Bearer ${requester2Token}`);

    expect(res.status).toBe(403);
  });

  it('agent can view their assigned ticket', async () => {
    (mockPrisma.ticket.findUnique as jest.Mock).mockResolvedValue(mockTicket);

    const res = await request(app)
      .get(`/tickets/${TICKET_ID}`)
      .set('Authorization', `Bearer ${agentToken}`);

    expect(res.status).toBe(200);
  });

  it('agent cannot view a ticket assigned to a different agent', async () => {
    (mockPrisma.ticket.findUnique as jest.Mock).mockResolvedValue(mockTicket);

    const res = await request(app)
      .get(`/tickets/${TICKET_ID}`)
      .set('Authorization', `Bearer ${agent2Token}`);

    expect(res.status).toBe(403);
  });

  it('returns 404 for a non-existent ticket', async () => {
    (mockPrisma.ticket.findUnique as jest.Mock).mockResolvedValue(null);

    const res = await request(app)
      .get('/tickets/does-not-exist')
      .set('Authorization', `Bearer ${requesterToken}`);

    expect(res.status).toBe(404);
  });
});

// ─── Status transitions ───────────────────────────────────────────────────────

describe('PATCH /tickets/:id/status', () => {
  it('agent transitions OPEN → IN_PROGRESS successfully', async () => {
    (mockPrisma.ticket.findUnique as jest.Mock).mockResolvedValue(mockTicket);

    const updated = { ...mockTicket, status: 'IN_PROGRESS' };
    (mockPrisma.$transaction as jest.Mock).mockResolvedValue([updated, {}]);

    const res = await request(app)
      .patch(`/tickets/${TICKET_ID}/status`)
      .set('Authorization', `Bearer ${agentToken}`)
      .send({ status: 'IN_PROGRESS' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('IN_PROGRESS');
  });

  it('agent transitions IN_PROGRESS → RESOLVED successfully', async () => {
    const inProgressTicket = { ...mockTicket, status: 'IN_PROGRESS' };
    (mockPrisma.ticket.findUnique as jest.Mock).mockResolvedValue(inProgressTicket);

    const updated = { ...mockTicket, status: 'RESOLVED' };
    (mockPrisma.$transaction as jest.Mock).mockResolvedValue([updated, {}]);

    const res = await request(app)
      .patch(`/tickets/${TICKET_ID}/status`)
      .set('Authorization', `Bearer ${agentToken}`)
      .send({ status: 'RESOLVED' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('RESOLVED');
  });

  it('rejects invalid transition OPEN → RESOLVED with 422', async () => {
    (mockPrisma.ticket.findUnique as jest.Mock).mockResolvedValue(mockTicket);

    const res = await request(app)
      .patch(`/tickets/${TICKET_ID}/status`)
      .set('Authorization', `Bearer ${agentToken}`)
      .send({ status: 'RESOLVED' });

    expect(res.status).toBe(422);
    expect(res.body).toHaveProperty('error');
  });

  it('rejects transition on a RESOLVED ticket with 422', async () => {
    const resolvedTicket = { ...mockTicket, status: TicketStatus.RESOLVED };
    (mockPrisma.ticket.findUnique as jest.Mock).mockResolvedValue(resolvedTicket);

    const res = await request(app)
      .patch(`/tickets/${TICKET_ID}/status`)
      .set('Authorization', `Bearer ${agentToken}`)
      .send({ status: 'IN_PROGRESS' });

    expect(res.status).toBe(422);
  });

  it('returns 403 when requester tries to update status', async () => {
    const res = await request(app)
      .patch(`/tickets/${TICKET_ID}/status`)
      .set('Authorization', `Bearer ${requesterToken}`)
      .send({ status: 'IN_PROGRESS' });

    expect(res.status).toBe(403);
  });

  it('returns 403 when a different agent tries to update the ticket', async () => {
    (mockPrisma.ticket.findUnique as jest.Mock).mockResolvedValue(mockTicket);

    const res = await request(app)
      .patch(`/tickets/${TICKET_ID}/status`)
      .set('Authorization', `Bearer ${agent2Token}`)
      .send({ status: 'IN_PROGRESS' });

    expect(res.status).toBe(403);
  });

  it('returns 400 on invalid status value', async () => {
    const res = await request(app)
      .patch(`/tickets/${TICKET_ID}/status`)
      .set('Authorization', `Bearer ${agentToken}`)
      .send({ status: 'PENDING' });

    expect(res.status).toBe(400);
  });
});

// ─── Health endpoints ─────────────────────────────────────────────────────────

describe('Health endpoints', () => {
  it('GET /health/live returns 200', async () => {
    const res = await request(app).get('/health/live');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('GET /health/ready returns 200 when DB is reachable', async () => {
    (mockPrisma.$queryRaw as jest.Mock).mockResolvedValue([{ '?column?': 1 }]);
    (mockPrisma.user.count as jest.Mock).mockResolvedValue(0);

    const res = await request(app).get('/health/ready');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('GET /health/ready returns 503 when DB is unreachable', async () => {
    (mockPrisma.$queryRaw as jest.Mock).mockRejectedValue(
      new Error('Connection refused'),
    );

    const res = await request(app).get('/health/ready');
    expect(res.status).toBe(503);
    expect(res.body.status).toBe('unavailable');
  });

  it('GET /version returns version info', async () => {
    const res = await request(app).get('/version');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('version');
    expect(res.body).toHaveProperty('commit');
  });
});
