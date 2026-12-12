import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, CheckCircle2, RotateCcw, AlertTriangle, Clock } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { ComplaintView } from '../types';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';

export function ComplaintDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [comment, setComment] = useState('');

  const { data: c, isLoading } = useQuery({
    queryKey: ['complaint', id],
    queryFn: () => apiFetch<ComplaintView>(`/complaints/${id}`)
  });

  const verifyMutation = useMutation({
    mutationFn: (result: 'fixed' | 'not_fixed') =>
      apiFetch<ComplaintView>(`/complaints/${id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ result, comment })
      }),
    onSuccess: () => {
      setComment('');
      qc.invalidateQueries({ queryKey: ['complaint', id] });
    }
  });

  if (isLoading || !c) {
    return <div className="max-w-4xl mx-auto px-4 py-10 text-sm text-slate-500">Loading complaint...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="font-mono font-bold text-sm text-[#13845B]">{c.code}</span>
          <div className="flex items-center gap-2">
            <PriorityBadge priority={c.priority} />
            <StatusBadge status={c.status} />
          </div>
        </div>
        <h1 className="text-2xl font-bold text-slate-900">{c.title}</h1>
        <p className="text-sm text-slate-600 mt-2">{c.description}</p>
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {c.address} ({c.area})</span>
          <span>Category: <strong>{c.category}</strong></span>
          {c.department && <span>Dept: <strong>{c.department}</strong></span>}
          {c.officerName && <span>Officer: <strong>{c.officerName}</strong></span>}
          {c.deadline && (
            <span className="flex items-center gap-1">
              <Clock className="w-4 h-4" /> SLA: {new Date(c.deadline).toLocaleString()}
            </span>
          )}
        </div>
      </div>

      {/* Level 2 Citizen Verification */}
      {c.status === 'AWAITING_VERIFICATION' && user && (
        <div className="bg-purple-50 border border-purple-200 rounded-2xl p-5 sm:p-6">
          <h2 className="font-bold text-purple-950 text-lg">Level 2 Citizen Verification</h2>
          <p className="text-sm text-purple-800 mt-1">
            The field crew has submitted repair evidence. Please confirm if the problem is resolved.
          </p>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Optional verification comment or reason if reopening..."
            className="w-full mt-3 px-3.5 py-2.5 rounded-xl border border-purple-200 bg-white text-sm"
            rows={2}
          />
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              onClick={() => verifyMutation.mutate('fixed')}
              disabled={verifyMutation.isPending}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#13845B] text-white font-semibold text-sm min-h-[44px]"
            >
              <CheckCircle2 className="w-4 h-4" /> Yes, Fixed (Close)
            </button>
            <button
              onClick={() => verifyMutation.mutate('not_fixed')}
              disabled={verifyMutation.isPending}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 text-white font-semibold text-sm min-h-[44px]"
            >
              <RotateCcw className="w-4 h-4" /> No, Still Exists (Reopen)
            </button>
          </div>
        </div>
      )}

      {/* Photos */}
      {c.images.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
          <h2 className="font-bold text-slate-900 mb-3">Photo Evidence</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {c.images.map((img) => (
              <div key={img.id} className="rounded-xl overflow-hidden border border-slate-200">
                <img src={img.url} alt={img.type} className="w-full h-40 object-cover" />
                <div className="px-2.5 py-1.5 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                  {img.type}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Escalations */}
      {c.escalations.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5">
          <h2 className="font-bold text-red-900 flex items-center gap-2 mb-2">
            <AlertTriangle className="w-5 h-5" /> SLA Escalation History
          </h2>
          <div className="space-y-2">
            {c.escalations.map((e) => (
              <div key={e.id} className="text-xs text-red-800 bg-white/70 p-3 rounded-xl">
                <strong>Tier {e.escalationTier} ({e.escalatedTo}):</strong> {e.reason} —{' '}
                {new Date(e.escalatedAt).toLocaleString()}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Field Updates */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <h2 className="font-bold text-slate-900 mb-3">Work & Verification Timeline</h2>
        {c.updates.length === 0 ? (
          <p className="text-sm text-slate-500">No field updates logged yet.</p>
        ) : (
          <div className="space-y-3">
            {c.updates.map((u) => (
              <div key={u.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm">
                <div className="flex items-center justify-between">
                  <StatusBadge status={u.status} />
                  <span className="text-xs text-slate-400">{new Date(u.createdAt).toLocaleString()}</span>
                </div>
                {u.note && <p className="mt-2 text-slate-700">{u.note}</p>}
                {u.contractor && (
                  <p className="mt-1 text-xs text-slate-500">
                    Contractor: {u.contractor} • Supervisor: {u.supervisor} • Materials: {u.materials}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
