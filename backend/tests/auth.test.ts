import request from 'supertest';
import bcrypt from 'bcrypt';
import { Role } from '@prisma/client';
import app from '../src/app';

// Mock Prisma so tests run without a real database
jest.mock('../src/utils/prisma', () => ({
  __esModule: true,
  default: {
    user: {
      findUnique: jest.fn(),
      count: jest.fn().mockResolvedValue(1),
    },
    $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
    $disconnect: jest.fn(),
  },
}));

import prisma from '../src/utils/prisma';
const mockPrisma = prisma as jest.Mocked<typeof prisma>;

describe('POST /auth/login', () => {
  const validHash = bcrypt.hashSync('correctpassword', 10);

  const mockUser = {
    id: 'user-1',
    name: 'Alice Johnson',
    email: 'alice@example.com',
    passwordHash: validHash,
    role: Role.REQUESTER,
    createdAt: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 200 and a token on valid credentials', async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);

    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'alice@example.com', password: 'correctpassword' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user).toMatchObject({
      id: 'user-1',
      email: 'alice@example.com',
      role: 'REQUESTER',
    });
    // Password hash must never appear in the response
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  it('returns 401 on wrong password', async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);

    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'alice@example.com', password: 'wrongpassword' });

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty('error');
  });

  it('returns 401 on unknown email', async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);

    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'nobody@example.com', password: 'anypassword' });

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty('error');
  });

  it('returns 400 on missing fields', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'alice@example.com' });

    expect(res.status).toBe(400);
  });

  it('returns 400 on invalid email format', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'not-an-email', password: 'password123' });

    expect(res.status).toBe(400);
  });
});
