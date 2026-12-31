import { PrismaClient, Role, Priority, TicketStatus } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Clear existing data in dependency order
  await prisma.ticketEvent.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.user.deleteMany();

  const SALT_ROUNDS = 10;

  // Create requesters
  const requester1 = await prisma.user.create({
    data: {
      name: 'Alice Johnson',
      email: 'alice@example.com',
      passwordHash: await bcrypt.hash('password123', SALT_ROUNDS),
      role: Role.REQUESTER,
    },
  });

  const requester2 = await prisma.user.create({
    data: {
      name: 'Bob Smith',
      email: 'bob@example.com',
      passwordHash: await bcrypt.hash('password123', SALT_ROUNDS),
      role: Role.REQUESTER,
    },
  });

  // Create agents
  const agent1 = await prisma.user.create({
    data: {
      name: 'Carol Williams',
      email: 'carol@example.com',
      passwordHash: await bcrypt.hash('password123', SALT_ROUNDS),
      role: Role.AGENT,
    },
  });

  const agent2 = await prisma.user.create({
    data: {
      name: 'David Brown',
      email: 'david@example.com',
      passwordHash: await bcrypt.hash('password123', SALT_ROUNDS),
      role: Role.AGENT,
    },
  });

  // Create tickets
  const ticket1 = await prisma.ticket.create({
    data: {
      title: 'Cannot access email client',
      description: 'Outlook fails to open and shows error code 0x80070005 on startup.',
      priority: Priority.HIGH,
      status: TicketStatus.IN_PROGRESS,
      ownerId: requester1.id,
      assignedAgentId: agent1.id,
    },
  });

  const ticket2 = await prisma.ticket.create({
    data: {
      title: 'Printer not responding',
      description: 'The shared printer on Floor 2 is offline and not accepting print jobs.',
      priority: Priority.MEDIUM,
      status: TicketStatus.OPEN,
      ownerId: requester1.id,
      assignedAgentId: agent1.id,
    },
  });

  const ticket3 = await prisma.ticket.create({
    data: {
      title: 'VPN connection drops frequently',
      description: 'VPN disconnects every 15–20 minutes when working from home.',
      priority: Priority.HIGH,
      status: TicketStatus.RESOLVED,
      ownerId: requester1.id,
      assignedAgentId: agent2.id,
    },
  });

  const ticket4 = await prisma.ticket.create({
    data: {
      title: 'Request for additional monitor',
      description: 'Need a second monitor for my workstation to improve productivity.',
      priority: Priority.LOW,
      status: TicketStatus.OPEN,
      ownerId: requester2.id,
      assignedAgentId: agent2.id,
    },
  });

  const ticket5 = await prisma.ticket.create({
    data: {
      title: 'Software installation request',
      description: 'Please install Adobe Acrobat Pro on my laptop for PDF editing.',
      priority: Priority.MEDIUM,
      status: TicketStatus.IN_PROGRESS,
      ownerId: requester2.id,
      assignedAgentId: agent1.id,
    },
  });

  const ticket6 = await prisma.ticket.create({
    data: {
      title: 'Password reset for internal portal',
      description: 'Locked out of the HR portal after too many failed login attempts.',
      priority: Priority.HIGH,
      status: TicketStatus.RESOLVED,
      ownerId: requester2.id,
      assignedAgentId: agent2.id,
    },
  });

  // Seed ticket events for tickets that have progressed
  await prisma.ticketEvent.createMany({
    data: [
      // ticket1: OPEN -> IN_PROGRESS
      {
        ticketId: ticket1.id,
        actorId: agent1.id,
        previousStatus: TicketStatus.OPEN,
        newStatus: TicketStatus.IN_PROGRESS,
      },
      // ticket3: OPEN -> IN_PROGRESS -> RESOLVED
      {
        ticketId: ticket3.id,
        actorId: agent2.id,
        previousStatus: TicketStatus.OPEN,
        newStatus: TicketStatus.IN_PROGRESS,
      },
      {
        ticketId: ticket3.id,
        actorId: agent2.id,
        previousStatus: TicketStatus.IN_PROGRESS,
        newStatus: TicketStatus.RESOLVED,
      },
      // ticket5: OPEN -> IN_PROGRESS
      {
        ticketId: ticket5.id,
        actorId: agent1.id,
        previousStatus: TicketStatus.OPEN,
        newStatus: TicketStatus.IN_PROGRESS,
      },
      // ticket6: OPEN -> IN_PROGRESS -> RESOLVED
      {
        ticketId: ticket6.id,
        actorId: agent2.id,
        previousStatus: TicketStatus.OPEN,
        newStatus: TicketStatus.IN_PROGRESS,
      },
      {
        ticketId: ticket6.id,
        actorId: agent2.id,
        previousStatus: TicketStatus.IN_PROGRESS,
        newStatus: TicketStatus.RESOLVED,
      },
    ],
  });

  console.log('Seed complete.');
  console.log('\nSample credentials:');
  console.log('  Requesters: alice@example.com / password123');
  console.log('              bob@example.com   / password123');
  console.log('  Agents:     carol@example.com / password123');
  console.log('              david@example.com / password123');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
