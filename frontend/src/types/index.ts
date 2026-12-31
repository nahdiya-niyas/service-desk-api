export type Role = 'REQUESTER' | 'AGENT';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH';
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface TicketUser {
  id: string;
  name: string;
  email: string;
}

export interface TicketEvent {
  id: string;
  previousStatus: TicketStatus;
  newStatus: TicketStatus;
  createdAt: string;
  actor: TicketUser;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  status: TicketStatus;
  ownerId: string;
  assignedAgentId: string | null;
  createdAt: string;
  updatedAt: string;
  owner: TicketUser;
  assignedAgent: TicketUser | null;
  events: TicketEvent[];
}

export interface AuthResponse {
  token: string;
  user: User;
}
