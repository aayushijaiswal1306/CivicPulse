import type { ComplaintStatus, Priority } from '../types';

const STATUS_STYLES: Record<ComplaintStatus, string> = {
  SUBMITTED: 'bg-slate-100 text-slate-700 border-slate-200',
  UNDER_REVIEW: 'bg-sky-100 text-sky-800 border-sky-200',
  ASSIGNED: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  IN_PROGRESS: 'bg-amber-100 text-amber-800 border-amber-200',
  AWAITING_VERIFICATION: 'bg-purple-100 text-purple-800 border-purple-200',
  REOPENED: 'bg-rose-100 text-rose-800 border-rose-200',
  CLOSED: 'bg-emerald-100 text-emerald-800 border-emerald-200'
};

const PRIORITY_STYLES: Record<Priority, string> = {
  LOW: 'bg-slate-100 text-slate-600',
  MEDIUM: 'bg-blue-100 text-blue-700',
  HIGH: 'bg-orange-100 text-orange-700',
  CRITICAL: 'bg-red-100 text-red-700 font-semibold'
};

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${STATUS_STYLES[status]}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${PRIORITY_STYLES[priority]}`}>
      {priority}
    </span>
  );
}
