import { Priority } from '../types';

const labels: Record<Priority, string> = {
  LOW:    'Low',
  MEDIUM: 'Medium',
  HIGH:   'High',
};

export default function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={`badge badge-priority badge-${priority.toLowerCase()}`}>
      {labels[priority]}
    </span>
  );
}
