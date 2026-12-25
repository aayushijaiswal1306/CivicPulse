import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  MapPin, CheckCircle2, RotateCcw, AlertTriangle, Clock, Building2, UserCheck, ArrowLeft
} from 'lucide-react';
import { apiFetch, resolveFileUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { ComplaintView } from '../types';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import { ComplaintTimeline } from '../components/ComplaintTimeline';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';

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
      qc.invalidateQueries({ queryKey: ['analytics-summary'] });
    }
  });

  if (isLoading || !c) {
    return (
      <div className="max-w-5xl mx-auto py-10 space-y-4 animate-pulse">
        <div className="h-40 bg-white rounded-2xl border border-slate-200" />
        <div className="h-32 bg-white rounded-2xl border border-slate-200" />
      </div>
    );
  }

  const fallbackBefore =
    c.category.toLowerCase().includes('waste') || c.category.toLowerCase().includes('sanitation')
      ? '/images/garbage-before.jpg'
      : c.category.toLowerCase().includes('drain') || c.category.toLowerCase().includes('water')
      ? '/images/drain-before.jpg'
      : c.category.toLowerCase().includes('light')
      ? '/images/streetlight-before.jpg'
      : '/images/pothole-before.jpg';

  const fallbackAfter =
    c.category.toLowerCase().includes('waste') || c.category.toLowerCase().includes('sanitation')
      ? '/images/garbage-after.jpg'
      : c.category.toLowerCase().includes('light')
      ? '/images/streetlight-after.jpg'
      : c.category.toLowerCase().includes('drain') || c.category.toLowerCase().includes('water')
      ? '/images/drain-after.jpg'
      : '/images/pothole-after.jpg';

  const beforeImg = resolveFileUrl(c.images.find((i) => i.type === 'before' || i.type === 'report')?.url || fallbackBefore);
  const afterImg = resolveFileUrl(c.images.find((i) => i.type === 'after')?.url || fallbackAfter);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/explore"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#172B4D] hover:bg-slate-50 hover:border-[#1769D2]/40 transition-colors shadow-2xs"
        >
          <ArrowLeft className="w-4 h-4 text-[#1769D2]" /> Back to Community Feed
        </Link>
      </div>

      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="font-mono font-bold text-sm text-[#1769D2]">{c.code}</span>
          <div className="flex items-center gap-2">
            <PriorityBadge priority={c.priority} />
            <StatusBadge status={c.status} />
          </div>
        </div>
        <h1 className="text-2xl font-extrabold text-[#172B4D]">{c.title}</h1>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">{c.description}</p>

        <div className="mt-5 pt-4 border-t border-slate-100 grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#1769D2] shrink-0" />
            <span>{c.address} ({c.area})</span>
          </div>
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#1769D2] shrink-0" />
            <span>Dept: <strong>{c.department || 'Pending Triage'}</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#16A36A] shrink-0" />
            <span>Officer: <strong>{c.officerName || 'Unassigned'}</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#F2A900] shrink-0" />
            <span>Reported: <strong>{new Date(c.createdAt).toLocaleDateString()}</strong></span>
          </div>
        </div>
      </div>

      {/* 6-Stage Complaint Progress Timeline */}
      <ComplaintTimeline complaint={c} />

      {/* Interactive Before-and-After Image Comparison */}
      {(beforeImg || afterImg) && (
        <BeforeAfterSlider
          beforeUrl={beforeImg}
          afterUrl={afterImg}
          title={`${c.code} — ${c.title}`}
        />
      )}

      {/* Citizen Verification Panel */}
      {c.status === 'AWAITING_VERIFICATION' && user && (
        <div className="bg-white border-2 border-[#16A36A]/40 rounded-2xl p-5 sm:p-6 shadow-xs">
          <h2 className="font-bold text-[#0B2545] text-lg">Citizen Resolution Verification</h2>
          <p className="text-sm text-slate-600 mt-1">
            Review the Before &amp; After comparison above. Confirm if the repair resolved the issue, or reopen if work is incomplete.
          </p>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share feedback on the repair quality or explain why it needs reopening..."
            className="w-full mt-3 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#1769D2]"
            rows={2}
          />
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              onClick={() => verifyMutation.mutate('fixed')}
              disabled={verifyMutation.isPending}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#16A36A] hover:bg-[#128a59] text-white font-bold text-sm min-h-[44px] transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" /> Verify Resolution
            </button>
            <button
              onClick={() => verifyMutation.mutate('not_fixed')}
              disabled={verifyMutation.isPending}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E5484D] hover:bg-[#c9383d] text-white font-bold text-sm min-h-[44px] transition-colors"
            >
              <RotateCcw className="w-4 h-4" /> Reopen Complaint
            </button>
          </div>
        </div>
      )}

      {/* Escalations */}
      {c.escalations.length > 0 && (
        <div className="bg-red-50 border border-[#E5484D]/30 rounded-2xl p-5">
          <h2 className="font-bold text-[#E5484D] flex items-center gap-2 mb-2">
            <AlertTriangle className="w-5 h-5" /> SLA Escalation History
          </h2>
          <div className="space-y-2">
            {c.escalations.map((e) => (
              <div key={e.id} className="text-xs text-[#172B4D] bg-white p-3 rounded-xl border border-red-100">
                <strong>Tier {e.escalationTier} ({e.escalatedTo}):</strong> {e.reason} —{' '}
                {new Date(e.escalatedAt).toLocaleString()}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Work & Verification Updates */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
        <h2 className="font-bold text-[#172B4D] mb-3">Field Crew Activity Log</h2>
        {c.updates.length === 0 ? (
          <p className="text-sm text-slate-500">No field updates logged yet.</p>
        ) : (
          <div className="space-y-3">
            {c.updates.map((u) => (
              <div key={u.id} className="p-4 rounded-xl bg-[#F5F8FC] border border-slate-200 text-sm">
                <div className="flex items-center justify-between">
                  <StatusBadge status={u.status} />
                  <span className="text-xs text-slate-400">{new Date(u.createdAt).toLocaleString()}</span>
                </div>
                {u.note && <p className="mt-2 text-[#172B4D]">{u.note}</p>}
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
