import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PlusCircle, WifiOff, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { ComplaintView } from '../types';
import { StatusBadge } from '../components/StatusBadge';

export function CitizenDashboardPage() {
  const { user } = useAuth();
  const { data: myComplaints = [], isLoading } = useQuery({
    queryKey: ['my-complaints', user?.id],
    queryFn: () => apiFetch<ComplaintView[]>('/complaints/my'),
    enabled: !!user
  });

  const awaiting = myComplaints.filter((c) => c.status === 'AWAITING_VERIFICATION');

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome, {user?.name}</h1>
          <p className="text-sm text-slate-600">Citizen Dashboard • {user?.ward || 'Ward 42'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/report"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#13845B] text-white font-semibold text-sm min-h-[44px]"
          >
            <PlusCircle className="w-4 h-4" /> Report Problem
          </Link>
          <Link
            to="/drafts"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-sm min-h-[44px]"
          >
            <WifiOff className="w-4 h-4" /> Offline Drafts
          </Link>
        </div>
      </div>

      {awaiting.length > 0 && (
        <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4">
          <p className="font-bold text-purple-950 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> {awaiting.length} complaint(s) awaiting your verification
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {awaiting.map((c) => (
              <Link
                key={c.id}
                to={`/complaints/${c.id}`}
                className="px-3 py-1.5 rounded-lg bg-purple-700 text-white text-xs font-semibold"
              >
                Verify {c.code}
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <h2 className="font-bold text-slate-900 mb-4">My Reported Complaints</h2>
        {isLoading ? (
          <p className="text-sm text-slate-500">Loading...</p>
        ) : myComplaints.length === 0 ? (
          <p className="text-sm text-slate-500">You haven&apos;t reported any problems yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {myComplaints.map((c) => (
              <Link
                key={c.id}
                to={`/complaints/${c.id}`}
                className="block p-4 rounded-xl border border-slate-200 hover:border-[#13845B] transition-colors"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs font-bold text-[#13845B]">{c.code}</span>
                  <StatusBadge status={c.status} />
                </div>
                <h3 className="font-semibold text-slate-900">{c.title}</h3>
                <p className="text-xs text-slate-500 mt-1">{c.area} • {c.category}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
