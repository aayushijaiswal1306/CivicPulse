import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Megaphone, Clock, CheckCircle2, Timer, ArrowRight, MapPin, TrendingUp
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts';
import { apiFetch } from '../api/client';
import type { AnalyticsSummary, ComplaintView } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { CardSkeleton } from '../components/Skeleton';

export function HomePage() {
  const { data: stats } = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: () => apiFetch<AnalyticsSummary>('/analytics/summary')
  });

  const { data: complaints = [], isLoading } = useQuery({
    queryKey: ['complaints-public'],
    queryFn: () => apiFetch<ComplaintView[]>('/complaints')
  });

  const trendData = (stats?.trends || []).slice(-14);

  return (
    <div className="space-y-6">
      {/* Reference-Inspired Bright Sky & Green City Welcome Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#EEF5FF] via-[#E3F0FF] to-[#E6F7EE] border border-blue-200/70 p-6 sm:p-8 shadow-xs">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[#0B2545] leading-tight">
              Together for a <br className="hidden sm:block" />
              Cleaner &amp; <span className="text-[#16A36A]">Greener City</span>
            </h1>
            <p className="text-sm sm:text-base font-medium text-slate-600">
              Report. Track. Resolve. — Empowering citizens and municipal teams to build cleaner neighborhoods.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/report"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#0B2545] hover:bg-[#1769D2] text-white font-bold text-sm transition-colors shadow-md min-h-[46px]"
            >
              Report a Complaint <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Decorative City Skyline + Park Trees silhouette along bottom-right */}
        <svg
          className="pointer-events-none absolute right-0 bottom-0 h-28 sm:h-36 opacity-25"
          viewBox="0 0 360 120"
          fill="none"
          aria-hidden="true"
        >
          <rect x="60" y="45" width="28" height="75" rx="3" fill="#1769D2" />
          <rect x="96" y="20" width="36" height="100" rx="3" fill="#0B2545" />
          <rect x="140" y="38" width="30" height="82" rx="3" fill="#1769D2" />
          <rect x="178" y="15" width="40" height="105" rx="3" fill="#0B2545" />
          <rect x="226" y="48" width="26" height="72" rx="3" fill="#1769D2" />
          <circle cx="45" cy="92" r="24" fill="#16A36A" />
          <circle cx="275" cy="90" r="26" fill="#16A36A" />
          <circle cx="318" cy="96" r="20" fill="#16A36A" />
        </svg>
      </section>

      {/* 4 Tinted KPI Cards matching reference */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#EEF4FF] border border-blue-200/70 p-5 shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#1769D2] text-white flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-600">Total Complaints</p>
              <p className="text-2xl font-extrabold text-[#0B2545]">{stats?.total ?? '—'}</p>
            </div>
          </div>
          <p className="mt-2.5 text-xs font-semibold text-[#16A36A]">Active civic database</p>
        </div>

        <div className="rounded-2xl bg-[#FFF8E6] border border-amber-200/80 p-5 shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#F2A900] text-white flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-600">Pending</p>
              <p className="text-2xl font-extrabold text-[#0B2545]">{stats?.pendingCount ?? '—'}</p>
            </div>
          </div>
          <p className="mt-2.5 text-xs font-semibold text-[#B47B00]">
            {stats?.inProgressCount ?? 0} currently in progress
          </p>
        </div>

        <div className="rounded-2xl bg-[#EAF9F0] border border-emerald-200/80 p-5 shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#16A36A] text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-600">Resolved</p>
              <p className="text-2xl font-extrabold text-[#0B2545]">{stats?.resolvedCount ?? '—'}</p>
            </div>
          </div>
          <p className="mt-2.5 text-xs font-semibold text-[#16A36A]">
            {stats?.resolutionRate ?? 0}% resolution rate
          </p>
        </div>

        <div className="rounded-2xl bg-[#F2F0FF] border border-indigo-200/80 p-5 shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#5B4CE6] text-white flex items-center justify-center shrink-0">
              <Timer className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-600">Avg. Resolution Time</p>
              <p className="text-2xl font-extrabold text-[#0B2545]">
                {stats?.avgResolutionHours ? `${stats.avgResolutionHours}h` : '24h'}
              </p>
            </div>
          </div>
          <p className="mt-2.5 text-xs font-semibold text-slate-500">From report to closure</p>
        </div>
      </section>

      {/* Complaint Statistics Chart + Recent Complaints Side by Side (matching reference) */}
      <section className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-[#172B4D] text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#1769D2]" /> Complaint Statistics
            </h2>
            <span className="text-xs font-medium text-slate-500">Reported vs. Resolved</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Area type="monotone" dataKey="reported" name="Reported" stroke="#1769D2" fill="#1769D2" fillOpacity={0.14} strokeWidth={2.5} />
                <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#16A36A" fill="#16A36A" fillOpacity={0.16} strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-[#172B4D] text-base flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#1769D2]" /> Recent Complaints
            </h2>
            <Link to="/explore" className="text-xs font-bold text-[#1769D2] hover:underline">
              View All →
            </Link>
          </div>

          {isLoading ? (
            <CardSkeleton count={1} />
          ) : (
            <div className="grid grid-cols-1 gap-3 flex-1">
              {complaints.slice(0, 4).map((c) => {
                const thumb = c.images[0]?.url;
                return (
                  <Link
                    key={c.id}
                    to={`/complaints/${c.id}`}
                    className="rounded-xl border border-slate-200/80 bg-[#F5F8FC]/60 p-3 hover:border-[#1769D2]/50 hover:bg-white hover:shadow-xs transition-all flex items-center gap-3"
                  >
                    <div className="w-16 h-14 rounded-lg overflow-hidden bg-slate-100 shrink-0 flex items-center justify-center">
                      {thumb ? (
                        <img src={thumb} alt={c.title} className="w-full h-full object-cover" />
                      ) : (
                        <MapPin className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#1769D2]">{c.code}</span>
                        <StatusBadge status={c.status} />
                      </div>
                      <p className="font-bold text-xs text-[#172B4D] truncate">{c.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">{c.area} • {c.category}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
