import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTickets, deleteTicket } from '../api/tickets';
import { Ticket } from '../types';
import { ApiError } from '../api/client';
import TicketCard from '../components/TicketCard';
import Spinner from '../components/Spinner';

export default function RequesterDashboard() {
  const navigate = useNavigate();

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deletingTicketId, setDeletingTicketId] = useState<string | null>(null);

  useEffect(() => {
    getTickets()
      .then(setTickets)
      .catch((err) =>
        setError(
          err instanceof ApiError ? err.message : 'Failed to load tickets',
        ),
      )
      .finally(() => setLoading(false));
  }, []);

  async function handleDelete(ticketId: string) {
    setDeleteError('');
    setDeletingTicketId(ticketId);

    try {
      await deleteTicket(ticketId);

      setTickets((currentTickets) =>
        currentTickets.filter((ticket) => ticket.id !== ticketId),
      );
    } catch (err) {
      setDeleteError(
        err instanceof ApiError ? err.message : 'Failed to delete ticket',
      );
    } finally {
      setDeletingTicketId(null);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>My Tickets</h2>
          <p className="page-sub">
            {tickets.length} ticket{tickets.length !== 1 ? 's' : ''}
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => navigate('/requester/new')}
        >
          + New Ticket
        </button>
      </div>

      {loading && <Spinner />}

      {error && <div className="alert alert-error">{error}</div>}

      {deleteError && (
        <div className="alert alert-error">{deleteError}</div>
      )}

      {!loading && !error && tickets.length === 0 && (
        <div className="empty-state">
          <p>No tickets yet.</p>
          <button
            className="btn btn-primary"
            onClick={() => navigate('/requester/new')}
          >
            Create your first ticket
          </button>
        </div>
      )}

      <div className="ticket-list">
        {tickets.map((ticket) => (
          <TicketCard
            key={ticket.id}
            ticket={ticket}
            onDelete={handleDelete}
            deleting={deletingTicketId === ticket.id}
          />
        ))}
      </div>
    </div>
  );
}