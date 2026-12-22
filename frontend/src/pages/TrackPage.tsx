import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, MapPin } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { ComplaintView } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { ComplaintTimeline } from '../components/ComplaintTimeline';

export function TrackPage() {
  const [code, setCode] = useState('');
  const [result, setResult] = useState<ComplaintView | null>(null);
  const [error, setError] = useState('');

  const { data: allComplaints = [] } = useQuery({
    queryKey: ['complaints-track-samples'],
    queryFn: () => apiFetch<ComplaintView[]>('/complaints')
  });

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);
    try {
      const data = await apiFetch<ComplaintView>(`/complaints/code/${code.trim().toUpperCase()}`);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Complaint not found');
    }
  };

  // Pick diverse sample cases: Pending, Assigned, In Progress, Awaiting Verification, and Citizen Verified (Closed)
  const pendingSamples = allComplaints.filter((c) => c.status === 'SUBMITTED').slice(0, 2);
  const activeSamples = allComplaints.filter((c) => c.status === 'ASSIGNED' || c.status === 'IN_PROGRESS').slice(0, 2);
  const awaitingSamples = allComplaints.filter((c) => c.status === 'AWAITING_VERIFICATION').slice(0, 2);
  const verifiedSamples = allComplaints.filter((c) => c.status === 'CLOSED').slice(0, 2);
  const sampleList = [...verifiedSamples, ...awaitingSamples, ...activeSamples, ...pendingSamples];

  return (
    <div className="max-w-4xl mx-auto py-4 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#172B4D]">Track Complaint</h1>
        <p className="text-sm text-slate-500 mt-1">
          Enter your unique CP-#### code to check live status &amp; 6-stage timeline, or inspect verified, in-progress, and pending cases below.
        </p>
      </div>

      <form onSubmit={handleTrack} className="flex gap-2 max-w-xl">
        <input
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="e.g., CP-1040"
          className="flex-1 px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-mono uppercase"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-[#1769D2] hover:bg-[#1458b3] text-white font-semibold text-sm min-h-[44px]"
        >
          <Search className="w-4 h-4" /> Track
        </button>
      </form>

      {error && <p className="text-sm text-[#E5484D]">{error}</p>}

      {result && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#1769D2]/30 p-5 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-[#1769D2]">{result.code}</span>
              <StatusBadge status={result.status} />
            </div>
            <h2 className="font-bold text-lg text-[#172B4D]">{result.title}</h2>
            <p className="text-sm text-slate-600">{result.address} ({result.area})</p>
            <Link to={`/complaints/${result.id}`} className="inline-block text-sm font-semibold text-[#1769D2] hover:underline">
              Open Full Complaint Details →
            </Link>
          </div>
          <ComplaintTimeline complaint={result} />
        </div>
      )}

      {/* Sample Tracked Complaints across Verified, Resolved, In Progress, and Pending */}
      {!result && sampleList.length > 0 && (
        <div className="space-y-5 pt-2">
          <h2 className="font-bold text-[#172B4D] text-base">
            Tracked Complaints &amp; Live Timelines (Verified, Resolved, Active &amp; Pending)
          </h2>
          {sampleList.map((c) => (
            <div key={c.id} className="space-y-3">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCode(c.code)}
                      className="font-mono text-xs font-bold text-[#1769D2] hover:underline"
                    >
                      {c.code}
                    </button>
                    <StatusBadge status={c.status} />
                  </div>
                  <Link to={`/complaints/${c.id}`} className="font-bold text-sm text-[#172B4D] hover:text-[#1769D2] mt-1 block">
                    {c.title}
                  </Link>
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5" /> {c.address} ({c.area})
                  </p>
                </div>
                <Link
                  to={`/complaints/${c.id}`}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#172B4D]"
                >
                  View Details
                </Link>
              </div>
              <ComplaintTimeline complaint={c} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
