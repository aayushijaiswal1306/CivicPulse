import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Shield, AlertTriangle, Send, X, RefreshCw, BarChart3 } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { ComplaintView, EscalationRecord, Priority, UserSummary } from '../types';
import { PriorityBadge } from '../components/StatusBadge';

const DEPARTMENTS = ['PWD Roads', 'SWM Solid Waste', 'BESCOM Electrical', 'BWSSB Drainage'];

export function AdminDeskPage() {
  const qc = useQueryClient();
  const [dispatchTarget, setDispatchTarget] = useState<ComplaintView | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ComplaintView | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [fieldOfficerId, setFieldOfficerId] = useState<number>(0);
  const [priority, setPriority] = useState<Priority>('HIGH');
  const [slaDays, setSlaDays] = useState<number>(2);

  const { data: unassigned = [] } = useQuery({
    queryKey: ['admin-unassigned'],
    queryFn: () => apiFetch<ComplaintView[]>('/complaints/unassigned')
  });

  const { data: officers = [] } = useQuery({
    queryKey: ['field-officers'],
    queryFn: () => apiFetch<UserSummary[]>('/auth/officers')
  });

  const { data: escalations = [] } = useQuery({
    queryKey: ['admin-escalations'],
    queryFn: () => apiFetch<EscalationRecord[]>('/escalations')
  });

  const assignMutation = useMutation({
    mutationFn: () => {
      if (!dispatchTarget) throw new Error('No target');
      const officerId = fieldOfficerId || officers[0]?.id;
      return apiFetch(`/complaints/${dispatchTarget.id}/assign`, {
        method: 'POST',
        body: JSON.stringify({ fieldOfficerId: officerId, department, priority, slaDays })
      });
    },
    onSuccess: () => {
      setDispatchTarget(null);
      qc.invalidateQueries({ queryKey: ['admin-unassigned'] });
      qc.invalidateQueries({ queryKey: ['analytics-summary'] });
    }
  });

  const runEscalationMutation = useMutation({
    mutationFn: () => apiFetch('/escalations/run', { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-escalations'] })
  });

  const rejectMutation = useMutation({
    mutationFn: () => {
      if (!rejectTarget) throw new Error('No target');
      return apiFetch(`/complaints/${rejectTarget.id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: rejectReason })
      });
    },
    onSuccess: () => {
      setRejectTarget(null);
      setRejectReason('');
      qc.invalidateQueries({ queryKey: ['admin-unassigned'] });
      qc.invalidateQueries({ queryKey: ['analytics-summary'] });
    }
  });

  return (
    <div className="space-y-6">
      <div className="bg-[#0B2545] text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
            <Shield className="w-4 h-4" /> Municipal Headquarters Command Desk
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold mt-1">Grievance Triage &amp; Squad Dispatch</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/analytics"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-xs min-h-[44px]"
          >
            <BarChart3 className="w-4 h-4" /> Full Analytics
          </Link>
          <button
            onClick={() => runEscalationMutation.mutate()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1769D2] hover:bg-[#1458b3] text-white font-bold text-xs min-h-[44px]"
          >
            <RefreshCw className="w-4 h-4" /> Run SLA Check
          </button>
        </div>
      </div>

      {/* Triage Feed */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
        <h2 className="font-bold text-[#172B4D] text-lg mb-4">
          Incoming Grievance Triage Feed ({unassigned.length} unassigned)
        </h2>
        {unassigned.length === 0 ? (
          <p className="text-sm text-slate-500">All incoming grievances have been dispatched.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {unassigned.map((c) => (
              <div key={c.id} className="p-4 rounded-xl border border-slate-200 bg-[#F5F8FC] flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs font-bold text-[#1769D2]">{c.code}</span>
                    <PriorityBadge priority={c.priority} />
                  </div>
                  <Link to={`/complaints/${c.id}`} className="font-bold text-[#172B4D] hover:text-[#1769D2] text-sm">
                    {c.title}
                  </Link>
                  <p className="text-xs text-slate-500 mt-1">{c.area} • {c.category}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setDispatchTarget(c);
                      if (officers[0]) setFieldOfficerId(officers[0].id);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#1769D2] hover:bg-[#1458b3] text-white font-bold text-xs min-h-[44px]"
                  >
                    <Send className="w-3.5 h-3.5" /> Dispatch
                  </button>
                  <button
                    onClick={() => setRejectTarget(c)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#E5484D]/40 text-[#E5484D] hover:bg-red-50 font-bold text-xs min-h-[44px]"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Overdue Escalation Radar */}
      <div className="bg-white rounded-2xl border border-[#E5484D]/30 p-5 sm:p-6 shadow-xs">
        <h2 className="font-bold text-[#E5484D] text-lg flex items-center gap-2 mb-3">
          <AlertTriangle className="w-5 h-5" /> Overdue Escalation Radar ({escalations.length})
        </h2>
        {escalations.length === 0 ? (
          <p className="text-sm text-slate-500">No SLA breaches detected.</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {escalations.map((e) => (
              <div key={e.id} className="p-3.5 rounded-xl bg-red-50 border border-[#E5484D]/20 text-xs">
                <div className="flex items-center justify-between font-bold text-[#E5484D]">
                  <span>Tier {e.escalationTier}: {e.escalatedTo}</span>
                  <span>Complaint #{e.complaintId}</span>
                </div>
                <p className="text-[#172B4D] mt-1">{e.reason}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Squad Dispatcher Modal */}
      {dispatchTarget && (
        <div className="fixed inset-0 z-50 bg-[#0B2545]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-[#172B4D]">Squad Dispatcher ({dispatchTarget.code})</h3>
              <button onClick={() => setDispatchTarget(null)} className="p-1 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B4D] mb-1">Civic Department</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172B4D] mb-1">Lead Field Engineer</label>
              <select
                value={fieldOfficerId}
                onChange={(e) => setFieldOfficerId(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {officers.map((o) => (
                  <option key={o.id} value={o.id}>{o.name} ({o.ward})</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#172B4D] mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172B4D] mb-1">Binding SLA</label>
                <select
                  value={slaDays}
                  onChange={(e) => setSlaDays(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value={1}>1 Day</option>
                  <option value={2}>2 Days</option>
                  <option value={3}>3 Days</option>
                  <option value={5}>5 Days</option>
                </select>
              </div>
            </div>

            <button
              onClick={() => assignMutation.mutate()}
              disabled={assignMutation.isPending}
              className="w-full py-3 rounded-xl bg-[#1769D2] hover:bg-[#1458b3] text-white font-bold text-sm min-h-[44px]"
            >
              {assignMutation.isPending ? 'Dispatching...' : 'Confirm & Dispatch'}
            </button>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-[#0B2545]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-[#172B4D]">Reject Complaint ({rejectTarget.code})</h3>
              <button onClick={() => setRejectTarget(null)} className="p-1 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <textarea
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Provide reason for rejection (e.g., Duplicate report, insufficient evidence)..."
              rows={3}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <button
              onClick={() => rejectMutation.mutate()}
              disabled={!rejectReason.trim() || rejectMutation.isPending}
              className="w-full py-3 rounded-xl bg-[#E5484D] hover:bg-[#c9383d] text-white font-bold text-sm min-h-[44px] disabled:opacity-50"
            >
              {rejectMutation.isPending ? 'Rejecting...' : 'Confirm Reject & Notify Citizen'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
