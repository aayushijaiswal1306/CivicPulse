import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, RotateCcw, ShieldCheck } from 'lucide-react';
import { apiFetch, resolveFileUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { ComplaintView } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { CardSkeleton } from '../components/Skeleton';

export function VerificationPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [feedbackMap, setFeedbackMap] = useState<Record<number, string>>({});

  const { data: complaints = [], isLoading } = useQuery({
    queryKey: ['complaints-verification'],
    queryFn: () => apiFetch<ComplaintView[]>('/complaints')
  });

  const verifyMutation = useMutation({
    mutationFn: ({ id, result, comment }: { id: number; result: 'fixed' | 'not_fixed'; comment: string }) =>
      apiFetch(`/complaints/${id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ result, comment })
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['complaints-verification'] });
      qc.invalidateQueries({ queryKey: ['analytics-summary'] });
    }
  });

  const awaiting = complaints.filter((c) => c.status === 'AWAITING_VERIFICATION');
  const verified = complaints.filter((c) => c.status === 'CLOSED');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#172B4D] flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-[#16A36A]" /> Two-Level Resolution Verification
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Level 1: Field Officer uploads after-repair photo. Level 2: Citizen inspects Before &amp; After comparison to confirm or reopen.
        </p>
      </div>

      {isLoading ? (
        <CardSkeleton count={2} />
      ) : (
        <>
          <section className="space-y-4">
            <h2 className="font-bold text-[#172B4D] text-lg">
              Awaiting Citizen Verification ({awaiting.length})
            </h2>
            {awaiting.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                No complaints currently awaiting verification.
              </div>
            ) : (
              awaiting.map((c) => {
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
                const beforeUrl = resolveFileUrl(c.images.find((i) => i.type === 'before' || i.type === 'report')?.url || fallbackBefore);
                const afterUrl = resolveFileUrl(c.images.find((i) => i.type === 'after')?.url || fallbackAfter);
                return (
                  <div key={c.id} className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-[#1769D2]">{c.code}</span>
                        <Link to={`/complaints/${c.id}`} className="block font-bold text-lg text-[#172B4D] hover:text-[#1769D2]">
                          {c.title}
                        </Link>
                      </div>
                      <StatusBadge status={c.status} />
                    </div>

                    {(beforeUrl || afterUrl) && (
                      <BeforeAfterSlider beforeUrl={beforeUrl} afterUrl={afterUrl} />
                    )}

                    {user ? (
                      <div className="pt-2 space-y-3">
                        <input
                          value={feedbackMap[c.id] || ''}
                          onChange={(e) => setFeedbackMap({ ...feedbackMap, [c.id]: e.target.value })}
                          placeholder="Verification feedback or reason if problem still exists..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                        />
                        <div className="flex flex-wrap gap-3">
                          <button
                            onClick={() =>
                              verifyMutation.mutate({
                                id: c.id,
                                result: 'fixed',
                                comment: feedbackMap[c.id] || 'Verified fixed by citizen.'
                              })
                            }
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#16A36A] hover:bg-[#128a59] text-white font-bold text-sm min-h-[44px]"
                          >
                            <CheckCircle2 className="w-4 h-4" /> YES, THE PROBLEM IS FIXED
                          </button>
                          <button
                            onClick={() =>
                              verifyMutation.mutate({
                                id: c.id,
                                result: 'not_fixed',
                                comment: feedbackMap[c.id] || 'Issue still exists.'
                              })
                            }
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E5484D] hover:bg-[#c9383d] text-white font-bold text-sm min-h-[44px]"
                          >
                            <RotateCcw className="w-4 h-4" /> NO, THE PROBLEM STILL EXISTS
                          </button>
                        </div>
                      </div>
                    ) : (
                      <Link to="/login" className="inline-block text-xs font-bold text-[#1769D2] hover:underline">
                        Sign in as Citizen to verify or reopen →
                      </Link>
                    )}
                  </div>
                );
              })
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-bold text-[#172B4D] text-lg">
              Recently Citizen-Verified &amp; Closed ({verified.length})
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {verified.map((c) => (
                <Link
                  key={c.id}
                  to={`/complaints/${c.id}`}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 hover:border-[#16A36A] transition-colors"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs font-bold text-[#1769D2]">{c.code}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="font-bold text-[#172B4D] text-sm">{c.title}</p>
                  <p className="text-xs text-slate-500 mt-1">{c.area} • Closed {c.closedAt ? new Date(c.closedAt).toLocaleDateString() : ''}</p>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
