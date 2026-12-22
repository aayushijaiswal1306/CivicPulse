import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  PlusCircle, WifiOff, CheckCircle2, FileText, Clock, Timer, ArrowRight, MapPin
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { AnalyticsSummary, ComplaintView } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { StatCard } from '../components/StatCard';
import { CardSkeleton } from '../components/Skeleton';

export function CitizenDashboardPage() {
  const { user } = useAuth();

  const { data: myComplaints = [], isLoading } = useQuery({
    queryKey: ['my-complaints', user?.id],
    queryFn: () => apiFetch<ComplaintView[]>('/complaints/my'),
    enabled: !!user
  });

  const { data: stats } = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: () => apiFetch<AnalyticsSummary>('/analytics/summary')
  });

  const awaiting = myComplaints.filter((c) => c.status === 'AWAITING_VERIFICATION');
  const myPending = myComplaints.filter((c) => c.status !== 'CLOSED' && c.status !== 'AWAITING_VERIFICATION').length;
  const myResolved = myComplaints.filter((c) => c.status === 'CLOSED' || c.status === 'AWAITING_VERIFICATION').length;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="rounded-2xl bg-[#0B2545] text-white p-6 sm:p-7 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            Citizen Portal • {user?.ward || 'Ward 42'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            Together for a Cleaner &amp; Greener City
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Welcome, {user?.name}. Track your reports and verify completed municipal work.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            to="/report"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#16A36A] hover:bg-[#128a59] text-white font-bold text-sm min-h-[44px]"
          >
            <PlusCircle className="w-4 h-4" /> Report a Complaint
          </Link>
          <Link
            to="/drafts"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm min-h-[44px]"
          >
            <WifiOff className="w-4 h-4" /> Drafts
          </Link>
        </div>
      </section>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="My Total Reports" value={myComplaints.length} icon={FileText} accent="navy" />
        <StatCard label="Pending / Active" value={myPending} icon={Clock} accent="amber" />
        <StatCard label="Resolved Reports" value={myResolved} icon={CheckCircle2} accent="green" />
        <StatCard
          label="Avg City Resolution"
          value={stats?.avgResolutionHours ? `${stats.avgResolutionHours}h` : '24.0h'}
          icon={Timer}
          accent="blue"
        />
      </section>

      {/* Citizen Verification Prompt */}
      {awaiting.length > 0 && (
        <div className="bg-emerald-50 border border-[#16A36A]/30 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-bold text-[#0B2545] text-sm flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#16A36A]" />
              {awaiting.length} resolved complaint(s) awaiting your Before &amp; After verification
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Compare the before-and-after repair photographs to confirm closure or reopen.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {awaiting.map((c) => (
              <Link
                key={c.id}
                to={`/complaints/${c.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#16A36A] hover:bg-[#128a59] text-white text-xs font-bold min-h-[40px]"
              >
                Verify {c.code} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* My Complaints List */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-[#172B4D] text-lg">My Reported Complaints</h2>
          <Link to="/explore" className="text-xs font-bold text-[#1769D2] hover:underline">
            Explore Community Feed →
          </Link>
        </div>

        {isLoading ? (
          <CardSkeleton count={2} />
        ) : myComplaints.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-slate-500">You haven&apos;t reported any civic problems yet.</p>
            <Link
              to="/report"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1769D2] text-white text-xs font-bold"
            >
              <PlusCircle className="w-4 h-4" /> Submit First Complaint
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {myComplaints.map((c) => (
              <Link
                key={c.id}
                to={`/complaints/${c.id}`}
                className="block p-4 rounded-xl border border-slate-200 hover:border-[#1769D2] hover:shadow-sm transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs font-bold text-[#1769D2]">{c.code}</span>
                  <StatusBadge status={c.status} />
                </div>
                <h3 className="font-bold text-[#172B4D]">{c.title}</h3>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {c.area} • {c.category}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
