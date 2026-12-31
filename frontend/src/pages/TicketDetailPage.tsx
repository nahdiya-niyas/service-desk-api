import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getTicket, updateTicketStatus } from '../api/tickets';
import { Ticket, TicketStatus } from '../types';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import Spinner from '../components/Spinner';

const NEXT_STATUS: Partial<Record<TicketStatus, TicketStatus>> = {
  OPEN:        'IN_PROGRESS',
  IN_PROGRESS: 'RESOLVED',
};

const NEXT_LABEL: Partial<Record<TicketStatus, string>> = {
  OPEN:        'Start — mark In Progress',
  IN_PROGRESS: 'Resolve ticket',
};

export default function TicketDetailPage() {
  const { id }     = useParams<{ id: string }>();
  const navigate   = useNavigate();
  const { user }   = useAuth();

  const [ticket,   setTicket]   = useState<Ticket | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error,    setError]    = useState('');
  const [success,  setSuccess]  = useState('');

  useEffect(() => {
    if (!id) return;
    getTicket(id)
      .then(setTicket)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load ticket'))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleStatusUpdate() {
    if (!ticket) return;
    const next = NEXT_STATUS[ticket.status];
    if (!next) return;
    setUpdating(true);
    setError('');
    setSuccess('');
    try {
      const updated = await updateTicketStatus(ticket.id, next);
      setTicket(updated);
      setSuccess('Status updated.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Update failed');
    } finally {
      setUpdating(false);
    }
  }

  const backPath = user?.role === 'AGENT' ? '/agent' : '/requester';

  if (loading) return (
    <div className="page"><Spinner /></div>
  );

  if (error && !ticket) return (
    <div className="page">
      <div className="alert alert-error">{error}</div>
      <button className="btn btn-ghost" onClick={() => navigate(backPath)}>← Back</button>
    </div>
  );

  if (!ticket) return null;

  return (
    <div className="page page-narrow">
      <div className="page-header">
        <h2>Ticket Detail</h2>
        <button className="btn btn-ghost" onClick={() => navigate(backPath)}>← Back</button>
      </div>

      {error   && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <div className="detail-header">
          <h3>{ticket.title}</h3>
          <div className="ticket-badges">
            <PriorityBadge priority={ticket.priority} />
            <StatusBadge   status={ticket.status} />
          </div>
        </div>

        <p className="detail-desc">{ticket.description}</p>

        <div className="detail-grid">
          <div className="detail-item">
            <span className="detail-label">Ticket ID</span>
            <span className="detail-value mono">#{ticket.id.slice(-8)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Requester</span>
            <span className="detail-value">{ticket.owner.name}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Assigned Agent</span>
            <span className="detail-value">{ticket.assignedAgent?.name ?? '—'}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Created</span>
            <span className="detail-value">{new Date(ticket.createdAt).toLocaleString()}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Last Updated</span>
            <span className="detail-value">{new Date(ticket.updatedAt).toLocaleString()}</span>
          </div>
        </div>

        {user?.role === 'AGENT' && NEXT_STATUS[ticket.status] && (
          <div className="detail-actions">
            <button
              className="btn btn-primary"
              onClick={handleStatusUpdate}
              disabled={updating}
            >
              {updating ? 'Updating…' : NEXT_LABEL[ticket.status]}
            </button>
          </div>
        )}
      </div>

      {ticket.events.length > 0 && (
        <div className="card">
          <h4>History</h4>
          <ul className="event-list">
            {ticket.events.map((ev) => (
              <li key={ev.id} className="event-item">
                <span className="event-actor">{ev.actor.name}</span> changed status from{' '}
                <StatusBadge status={ev.previousStatus} /> → <StatusBadge status={ev.newStatus} />
                <span className="event-time">{new Date(ev.createdAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
