import { api } from './client';
import { Ticket, Priority, TicketStatus } from '../types';

export function getTickets() {
  return api.get<Ticket[]>('/tickets');
}

export function getTicket(id: string) {
  return api.get<Ticket>(`/tickets/${id}`);
}

export function createTicket(data: {
  title: string;
  description: string;
  priority: Priority;
}) {
  return api.post<Ticket>('/tickets', data);
}

export function updateTicketStatus(id: string, status: TicketStatus) {
  return api.patch<Ticket>(`/tickets/${id}/status`, { status });
}

export function deleteTicket(id: string) {
  return api.delete<{ message: string }>(`/tickets/${id}`);
}