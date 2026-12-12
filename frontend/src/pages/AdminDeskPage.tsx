import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Shield, AlertTriangle, Send, BarChart3, X, RefreshCw } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { apiFetch } from '../api/client';
import type { AnalyticsSummary, ComplaintView, EscalationRecord, Priority, UserSummary } from '../types';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';

const DEPARTMENTS = ['PWD Roads', 'SWM Solid Waste', 'BESCOM Electrical', 'BWSSB Drainage'];
const PIE_COLORS = ['#3187D5', '#13845B', '#F39C32', '#E11D48', '#8B5CF6'];

export function AdminDeskPage() {
  const qc = useQueryClient();
  const [dispatchTarget, setDispatchTarget] = useState<ComplaintView | null>(null);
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

  const { data: analytics } = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: () => apiFetch<AnalyticsSummary>('/analytics/summary')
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

  const categoryData = analytics
    ? Object.entries(analytics.byCategory).map(([name, value]) => ({ name, value }))
    : [];
  const statusData = analytics
    ? Object.entries(analytics.byStatus).map(([name, value]) => ({ name: name.replace(/_/g, ' '), value }))
    : [];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-sky-50/40">
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <div className="bg-slate-900 text-white rounded-2xl p-5 border-l-8 border-[#3187D5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[#3187D5] text-xs font-bold uppercase tracking-wider">
              <Shield className="w-4 h-4" /> Municipal Headquarters Command Desk
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold mt-1">Grievance Triage & Squad Dispatch</h1>
          </div>
          <button
            onClick={() => runEscalationMutation.mutate()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3187D5] text-white font-bold text-xs min-h-[44px]"
          >
            <RefreshCw className="w-4 h-4" /> Run SLA Escalation Check
          </button>
        </div>

        {/* Triage Feed */}
        <div className="bg-white rounded-2xl border border-blue-200 p-5 shadow-sm">
          <h2 className="font-bold text-slate-900 text-lg mb-4">
            Incoming Grievance Triage Feed ({unassigned.length} unassigned)
          </h2>
          {unassigned.length === 0 ? (
            <p className="text-sm text-slate-500">All incoming grievances have been dispatched.</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {unassigned.map((c) => (
                <div key={c.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-xs font-bold text-[#3187D5]">{c.code}</span>
                      <PriorityBadge priority={c.priority} />
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm">{c.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">{c.area} • {c.category}</p>
                  </div>
                  <button
                    onClick={() => {
                      setDispatchTarget(c);
                      if (officers[0]) setFieldOfficerId(officers[0].id);
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#3187D5] text-white font-bold text-xs min-h-[44px]"
                  >
                    <Send className="w-3.5 h-3.5" /> Dispatch Squad
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Overdue Escalation Radar */}
        <div className="bg-white rounded-2xl border border-red-200 p-5 shadow-sm">
          <h2 className="font-bold text-red-900 text-lg flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5 text-red-600" /> Overdue Escalation Radar ({escalations.length})
          </h2>
          {escalations.length === 0 ? (
            <p className="text-sm text-slate-500">No SLA breaches detected.</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {escalations.map((e) => (
                <div key={e.id} className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs">
                  <div className="flex items-center justify-between font-bold text-red-900">
                    <span>Tier {e.escalationTier}: {e.escalatedTo}</span>
                    <span>Complaint #{e.complaintId}</span>
                  </div>
                  <p className="text-red-700 mt-1">{e.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Analytics */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-4">
              <BarChart3 className="w-5 h-5 text-[#3187D5]" /> Complaints by Status
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusData}>
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#3187D5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="font-bold text-slate-900 mb-4">Category Breakdown</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryData} dataKey="value" nameKey="name" outerRadius={80} label>
                    {categoryData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Squad Dispatcher Modal */}
      {dispatchTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900">Squad Dispatcher ({dispatchTarget.code})</h3>
              <button onClick={() => setDispatchTarget(null)} className="p-1 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Civic Department</label>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Lead Field Engineer</label>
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Binding SLA</label>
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
              className="w-full py-3 rounded-xl bg-[#3187D5] text-white font-bold text-sm min-h-[44px]"
            >
              {assignMutation.isPending ? 'Dispatching...' : 'Confirm & Dispatch'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
