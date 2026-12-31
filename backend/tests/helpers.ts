import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { JwtPayload } from '../src/types';

const JWT_SECRET = 'test-jwt-secret-that-is-long-enough';

export function makeToken(payload: Partial<JwtPayload> & { sub: string; role: Role }): string {
  return jwt.sign(
    { email: payload.email ?? 'user@example.com', role: payload.role, sub: payload.sub },
    JWT_SECRET,
    { expiresIn: '1h' },
  );
}

export const REQUESTER_ID = 'requester-1';
export const REQUESTER2_ID = 'requester-2';
export const AGENT_ID = 'agent-1';
export const AGENT2_ID = 'agent-2';
export const TICKET_ID = 'ticket-1';

export const requesterToken = makeToken({ sub: REQUESTER_ID, role: Role.REQUESTER, email: 'alice@example.com' });
export const requester2Token = makeToken({ sub: REQUESTER2_ID, role: Role.REQUESTER, email: 'bob@example.com' });
export const agentToken = makeToken({ sub: AGENT_ID, role: Role.AGENT, email: 'carol@example.com' });
export const agent2Token = makeToken({ sub: AGENT2_ID, role: Role.AGENT, email: 'david@example.com' });

export const mockTicket = {
  id: TICKET_ID,
  title: 'Test ticket',
  description: 'A test ticket description',
  priority: 'HIGH',
  status: 'OPEN',
  ownerId: REQUESTER_ID,
  assignedAgentId: AGENT_ID,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  owner: { id: REQUESTER_ID, name: 'Alice', email: 'alice@example.com' },
  assignedAgent: { id: AGENT_ID, name: 'Carol', email: 'carol@example.com' },
  events: [],
};

export const mockUser = {
  id: REQUESTER_ID,
  name: 'Alice Johnson',
  email: 'alice@example.com',
  passwordHash: '$2b$10$placeholder',
  role: Role.REQUESTER,
  createdAt: new Date('2024-01-01'),
};
