import { TicketStatus } from '../types';

const labels: Record<TicketStatus, string> = {
  OPEN:        'Open',
  IN_PROGRESS: 'In Progress',
  RESOLVED:    'Resolved',
};

export default function StatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span className={`badge badge-status badge-${status.toLowerCase().replace('_', '-')}`}>
      {labels[status]}
    </span>
  );
}
