import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Megaphone, Clock, CheckCircle2, Timer, ArrowRight, MapPin, BarChart2
} from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts';
import { apiFetch } from '../api/client';
import type { AnalyticsSummary, ComplaintView } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { CardSkeleton } from '../components/Skeleton';

export function HomePage() {
  const [days, setDays] = useState<7 | 30 | 90>(30);

  const { data: stats } = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: () => apiFetch<AnalyticsSummary>('/analytics/summary')
  });

  const { data: complaints = [], isLoading } = useQuery({
    queryKey: ['complaints-public'],
    queryFn: () => apiFetch<ComplaintView[]>('/complaints')
  });

  const trendData = (stats?.trends || []).slice(-days);

  return (
    <div className="space-y-6">
      {/* Panoramic City Skyline & Greenery Photograph Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 shadow-sm min-h-[190px] sm:min-h-[210px] flex items-center">
        <img
          src="/images/city-banner.jpg"
          alt="Modern city skyline and greenery"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        {/* Subtle left readability overlay so text is crisp while keeping right skyline bright */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#F5F8FC]/95 via-[#F5F8FC]/75 to-transparent" />

        <div className="relative z-10 w-full px-6 sm:px-10 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold tracking-tight text-[#0B2545] leading-tight">
              Together for a <br />
              Cleaner &amp; <span className="text-[#16A36A]">Greener City</span>
            </h1>
            <p className="text-sm sm:text-base font-medium text-[#172B4D]/80 pt-0.5">
              Report. Track. Resolve.
            </p>
          </div>

          <div className="shrink-0">
            <Link
              to="/report"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#0B2545] hover:bg-[#1769D2] text-white font-bold text-sm transition-colors shadow-md min-h-[46px]"
            >
              Report a Complaint <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4 Statistics Cards matching reference proportions */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#EEF4FF] text-[#1769D2] flex items-center justify-center shrink-0">
            <Megaphone className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Total Complaints</p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-extrabold text-[#0B2545]">{stats?.total ?? '—'}</span>
              <span className="text-[11px] font-bold text-[#16A36A]">↑ Live</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFBEB] border border-amber-200/70 p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#FEF3C7] text-[#F2A900] flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-600">Pending</p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-extrabold text-[#0B2545]">{stats?.pendingCount ?? '—'}</span>
              <span className="text-[11px] font-semibold text-[#B47B00]">{stats?.inProgressCount ?? 0} active</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#ECFDF5] border border-emerald-200/70 p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#16A36A] text-white flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-600">Resolved</p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-extrabold text-[#0B2545]">{stats?.resolvedCount ?? '—'}</span>
              <span className="text-[11px] font-bold text-[#16A36A]">{stats?.resolutionRate ?? 0}%</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F5F3FF] border border-indigo-200/70 p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#EDE9FE] text-[#5B4CE6] flex items-center justify-center shrink-0">
            <Timer className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-600">Avg. Resolution Time</p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-extrabold text-[#0B2545]">
                {stats?.avgResolutionHours ? `${stats.avgResolutionHours}h` : '24h'}
              </span>
              <span className="text-[11px] font-semibold text-slate-500">avg</span>
            </div>
          </div>
        </div>
      </section>

      {/* Complaint Statistics Line Chart + Recent Complaints */}
      <section className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="font-bold text-[#172B4D] text-base flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-[#1769D2]" /> Complaint Statistics
            </h2>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1769D2]" /> Reported
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#16A36A]" /> Resolved
                </span>
              </div>
              <select
                value={days}
                onChange={(e) => setDays(Number(e.target.value) as 7 | 30 | 90)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#172B4D] bg-white"
              >
                <option value={7}>Last 7 Days</option>
                <option value={30}>Last 30 Days</option>
                <option value={90}>Last 90 Days</option>
              </select>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Line type="monotone" dataKey="reported" name="Reported" stroke="#1769D2" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#16A36A" strokeWidth={2.5} dot={false} />
              </LineChart>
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
                const cat = c.category.toLowerCase();
                const fallback =
                  cat.includes('waste') || cat.includes('sanitation')
                    ? '/images/garbage-before.jpg'
                    : cat.includes('drain') || cat.includes('water')
                    ? '/images/drain-before.jpg'
                    : '/images/pothole-before.jpg';
                const thumb =
                  c.images.find((i) => i.type === 'before' || i.type === 'report')?.url ||
                  c.images[0]?.url ||
                  fallback;
                return (
                  <Link
                    key={c.id}
                    to={`/complaints/${c.id}`}
                    className="rounded-xl border border-slate-200/80 bg-[#F5F8FC]/60 p-3 hover:border-[#1769D2]/50 hover:bg-white hover:shadow-xs transition-all flex items-center gap-3"
                  >
                    <div className="w-16 h-14 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                      <img src={thumb} alt={c.title} className="w-full h-full object-cover" />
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
