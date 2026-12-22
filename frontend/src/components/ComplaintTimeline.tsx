import {
  FileText, ShieldCheck, UserCheck, Wrench, CheckCircle2, Award, RotateCcw
} from 'lucide-react';
import type { ComplaintView } from '../types';

interface Stage {
  key: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  timestamp?: string;
}

function getActiveStageIndex(c: ComplaintView): number {
  switch (c.status) {
    case 'SUBMITTED':
      return 0; // Reported
    case 'UNDER_REVIEW':
      return 1; // Verified
    case 'ASSIGNED':
    case 'REOPENED':
      return 2; // Assigned (or Reopened back to crew)
    case 'IN_PROGRESS':
      return 3; // In Progress
    case 'AWAITING_VERIFICATION':
      return 4; // Resolved (by field officer)
    case 'CLOSED':
      return 5; // Citizen Verified (all 6 completed)
    default:
      return 0;
  }
}

export function ComplaintTimeline({ complaint }: { complaint: ComplaintView }) {
  const activeIdx = getActiveStageIndex(complaint);
  const isAllDone = complaint.status === 'CLOSED';
  const isReopened = complaint.status === 'REOPENED';

  const inProgressUpdate = complaint.updates.find((u) => u.status === 'IN_PROGRESS');
  const resolvedUpdate = complaint.updates.find((u) => u.status === 'AWAITING_VERIFICATION');

  const stages: Stage[] = [
    {
      key: 'reported',
      label: 'Reported',
      description: 'Logged by citizen',
      icon: FileText,
      timestamp: complaint.createdAt
    },
    {
      key: 'verified',
      label: 'Verified',
      description: 'Triaged by municipal HQ',
      icon: ShieldCheck,
      timestamp: activeIdx >= 1 || complaint.officerId ? complaint.createdAt : undefined
    },
    {
      key: 'assigned',
      label: 'Assigned',
      description: complaint.department ? `${complaint.department}` : 'Department & crew',
      icon: UserCheck,
      timestamp: complaint.officerId ? complaint.updatedAt : undefined
    },
    {
      key: 'in_progress',
      label: 'In Progress',
      description: 'Field crew mobilized',
      icon: Wrench,
      timestamp: inProgressUpdate?.createdAt
    },
    {
      key: 'resolved',
      label: 'Resolved',
      description: 'After-repair uploaded',
      icon: CheckCircle2,
      timestamp: resolvedUpdate?.createdAt
    },
    {
      key: 'citizen_verified',
      label: 'Citizen Verified',
      description: 'Confirmed & closed',
      icon: Award,
      timestamp: complaint.closedAt
    }
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-bold text-[#172B4D] text-base sm:text-lg">Complaint Progress Timeline</h2>
          <p className="text-xs text-slate-500">Live 6-stage resolution tracking</p>
        </div>
        {isReopened && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 border border-[#E5484D]/30 text-[#E5484D] text-xs font-bold">
            <RotateCcw className="w-3.5 h-3.5" /> Reopened by Citizen
          </span>
        )}
      </div>

      {isReopened && complaint.rejectionReason && (
        <div className="p-3 rounded-xl bg-red-50 border border-[#E5484D]/30 text-xs text-[#E5484D]">
          <strong>Reopen Reason:</strong> {complaint.rejectionReason}
        </div>
      )}

      {/* Desktop Horizontal / Mobile Vertical */}
      <div className="flex flex-col md:grid md:grid-cols-6 gap-4 md:gap-2">
        {stages.map((stage, idx) => {
          const isCompleted = isAllDone ? true : idx < activeIdx;
          const isCurrent = !isAllDone && idx === activeIdx;

          const circleClass = isCompleted
            ? 'bg-[#16A36A] text-white border-[#16A36A]'
            : isCurrent
            ? isReopened
              ? 'bg-[#E5484D] text-white border-[#E5484D] ring-4 ring-[#E5484D]/20'
              : 'bg-[#1769D2] text-white border-[#1769D2] ring-4 ring-[#1769D2]/20'
            : 'bg-slate-100 text-slate-400 border-slate-200';

          const lineClass = isCompleted ? 'bg-[#16A36A]' : 'bg-slate-200';

          return (
            <div key={stage.key} className="relative flex md:flex-col items-start md:items-center gap-3 md:gap-2">
              {/* Connector line (desktop) */}
              {idx < stages.length - 1 && (
                <div
                  className={`hidden md:block absolute top-5 left-[calc(50%+20px)] right-[calc(-50%+20px)] h-0.5 ${lineClass}`}
                />
              )}
              {/* Connector line (mobile) */}
              {idx < stages.length - 1 && (
                <div
                  className={`md:hidden absolute left-5 top-10 bottom-[-16px] w-0.5 ${lineClass}`}
                />
              )}

              <div
                className={`relative z-10 w-10 h-10 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${circleClass}`}
              >
                <stage.icon className="w-4 h-4" />
              </div>

              <div className="md:text-center min-w-0">
                <p
                  className={`text-xs font-bold ${
                    isCompleted
                      ? 'text-[#16A36A]'
                      : isCurrent
                      ? isReopened
                        ? 'text-[#E5484D]'
                        : 'text-[#1769D2]'
                      : 'text-slate-400'
                  }`}
                >
                  {stage.label}
                </p>
                <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{stage.description}</p>
                {stage.timestamp && (isCompleted || isCurrent) && (
                  <p className="text-[10px] text-slate-400 mt-1">
                    {new Date(stage.timestamp).toLocaleDateString()}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
