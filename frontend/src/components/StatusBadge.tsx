import type { ComplaintStatus, Priority } from '../types';

const STATUS_STYLES: Record<ComplaintStatus, string> = {
  SUBMITTED: 'bg-amber-50 text-[#B47B00] border-[#F2A900]/40',
  UNDER_REVIEW: 'bg-amber-50 text-[#B47B00] border-[#F2A900]/40',
  ASSIGNED: 'bg-blue-50 text-[#1769D2] border-[#1769D2]/30',
  IN_PROGRESS: 'bg-blue-50 text-[#2878D0] border-[#2878D0]/30',
  AWAITING_VERIFICATION: 'bg-emerald-50 text-[#16A36A] border-[#16A36A]/30',
  REOPENED: 'bg-red-50 text-[#E5484D] border-[#E5484D]/30',
  CLOSED: 'bg-emerald-50 text-[#16A36A] border-[#16A36A]/40'
};

const STATUS_LABELS: Record<ComplaintStatus, string> = {
  SUBMITTED: 'Pending (Reported)',
  UNDER_REVIEW: 'Verified',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  AWAITING_VERIFICATION: 'Resolved (Awaiting Verify)',
  REOPENED: 'Reopened',
  CLOSED: 'Citizen Verified'
};

const PRIORITY_STYLES: Record<Priority, string> = {
  LOW: 'bg-slate-100 text-slate-600',
  MEDIUM: 'bg-blue-50 text-[#1769D2]',
  HIGH: 'bg-amber-50 text-[#B47B00]',
  CRITICAL: 'bg-red-50 text-[#E5484D] font-semibold'
};

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_STYLES[status]}`}
    >
      {STATUS_LABELS[status] || status.replace(/_/g, ' ')}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold ${PRIORITY_STYLES[priority]}`}
    >
      {priority}
    </span>
  );
}
