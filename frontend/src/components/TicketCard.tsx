import { useNavigate } from 'react-router-dom';
import type { MouseEvent } from 'react';
import { Ticket } from '../types';
import StatusBadge from './StatusBadge';
import PriorityBadge from './PriorityBadge';

interface TicketCardProps {
  ticket: Ticket;
  onDelete?: (id: string) => void;
  deleting?: boolean;
}

export default function TicketCard({
  ticket,
  onDelete,
  deleting = false,
}: TicketCardProps) {
  const navigate = useNavigate();

  function handleDelete(e: MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();

    const confirmed = window.confirm(
      `Are you sure you want to delete "${ticket.title}"? This action cannot be undone.`,
    );

    if (confirmed && onDelete) {
      onDelete(ticket.id);
    }
  }

  return (
    <div
      className="ticket-card"
      onClick={() => navigate(`/tickets/${ticket.id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) =>
        e.key === 'Enter' && navigate(`/tickets/${ticket.id}`)
      }
    >
      <div className="ticket-card-header">
        <span className="ticket-title">{ticket.title}</span>

        <div className="ticket-badges">
          <PriorityBadge priority={ticket.priority} />
          <StatusBadge status={ticket.status} />
        </div>
      </div>

      <p className="ticket-desc">{ticket.description}</p>

      <div className="ticket-meta">
        <span>#{ticket.id.slice(-6)}</span>

        {ticket.assignedAgent && (
          <span>Agent: {ticket.assignedAgent.name}</span>
        )}

        <span>{new Date(ticket.createdAt).toLocaleDateString()}</span>
      </div>

      {onDelete && ticket.status === 'OPEN' && (
        <div className="ticket-card-actions">
          <button
            type="button"
            className="btn btn-danger"
            disabled={deleting}
            onClick={handleDelete}
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )}
    </div>
  );
}