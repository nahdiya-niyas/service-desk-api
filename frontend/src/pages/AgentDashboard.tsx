import { useState, useEffect } from 'react';
import { getTickets } from '../api/tickets';
import { Ticket } from '../types';
import { ApiError } from '../api/client';
import TicketCard from '../components/TicketCard';
import Spinner from '../components/Spinner';

export default function AgentDashboard() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    getTickets()
      .then(setTickets)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load tickets'))
      .finally(() => setLoading(false));
  }, []);

  const open       = tickets.filter((t) => t.status === 'OPEN');
  const inProgress = tickets.filter((t) => t.status === 'IN_PROGRESS');
  const resolved   = tickets.filter((t) => t.status === 'RESOLVED');

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>My Assigned Tickets</h2>
          <p className="page-sub">{tickets.length} ticket{tickets.length !== 1 ? 's' : ''} assigned to you</p>
        </div>
      </div>

      {loading && <Spinner />}
      {error   && <div className="alert alert-error">{error}</div>}

      {!loading && !error && tickets.length === 0 && (
        <div className="empty-state">
          <p>No tickets assigned to you yet.</p>
        </div>
      )}

      {!loading && tickets.length > 0 && (
        <div className="columns">
          <section>
            <h3 className="column-heading">Open <span className="count">{open.length}</span></h3>
            {open.map((t) => <TicketCard key={t.id} ticket={t} />)}
          </section>
          <section>
            <h3 className="column-heading">In Progress <span className="count">{inProgress.length}</span></h3>
            {inProgress.map((t) => <TicketCard key={t.id} ticket={t} />)}
          </section>
          <section>
            <h3 className="column-heading">Resolved <span className="count">{resolved.length}</span></h3>
            {resolved.map((t) => <TicketCard key={t.id} ticket={t} />)}
          </section>
        </div>
      )}
    </div>
  );
}
