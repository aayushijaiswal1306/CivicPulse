import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  FileText, Clock, CheckCircle2, Timer, PlusCircle, Map,
  Search, Users, ArrowRight, MapPin, ThumbsUp
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell
} from 'recharts';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { AnalyticsSummary, ComplaintView } from '../types';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { CardSkeleton } from '../components/Skeleton';

const DIST_COLORS = ['#F2A900', '#2878D0', '#16A36A', '#E5484D'];

export function HomePage() {
  const { user } = useAuth();

  const { data: stats } = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: () => apiFetch<AnalyticsSummary>('/analytics/summary')
  });

  const { data: complaints = [], isLoading } = useQuery({
    queryKey: ['complaints-public'],
    queryFn: () => apiFetch<ComplaintView[]>('/complaints')
  });

  const statusDist = stats
    ? [
        { name: 'Pending', value: stats.pendingCount },
        { name: 'In Progress', value: stats.inProgressCount },
        { name: 'Resolved', value: stats.resolvedCount },
        { name: 'Reopened', value: stats.reopenedCount }
      ].filter((d) => d.value > 0)
    : [];

  const categoryData = stats
    ? Object.entries(stats.byCategory).map(([name, value]) => ({ name, value }))
    : [];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0B2545] text-white p-6 sm:p-8 shadow-md">
        <div className="relative z-10 grid lg:grid-cols-3 gap-6 items-center">
          <div className="lg:col-span-2 space-y-3">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-emerald-300">
              Cleaner City. Happier You.
            </span>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
              Together for a Cleaner &amp; Greener City
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl">
              {user
                ? `Welcome back, ${user.name}. Track neighborhood resolutions, verify completed repairs, and collaborate with municipal teams.`
                : 'Report civic issues in seconds, monitor real-time municipal progress, and verify repairs with transparent before-and-after evidence.'}
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/report"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#16A36A] hover:bg-[#128a59] text-white font-bold text-sm transition-colors shadow-sm min-h-[44px]"
              >
                <PlusCircle className="w-4 h-4" /> Report a Complaint
              </Link>
              <Link
                to="/map"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm transition-colors min-h-[44px]"
              >
                <Map className="w-4 h-4" /> Open Live Map
              </Link>
            </div>
          </div>

          {/* City Skyline Banner Illustration */}
          <div className="hidden lg:flex justify-end">
            <svg width="240" height="140" viewBox="0 0 240 140" fill="none" aria-hidden="true">
              <rect x="20" y="65" width="32" height="65" rx="4" fill="#1769D2" opacity="0.45" />
              <rect x="60" y="35" width="38" height="95" rx="4" fill="#FFFFFF" opacity="0.18" />
              <rect x="106" y="20" width="44" height="110" rx="4" fill="#FFFFFF" opacity="0.26" />
              <rect x="158" y="50" width="34" height="80" rx="4" fill="#1769D2" opacity="0.55" />
              <path d="M225 45C192 45 170 65 170 95C170 105 173 114 178 122C205 119 225 95 225 45Z" fill="#16A36A" />
              <path d="M178 120C192 100 206 80 218 60" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </section>

      {/* 4 KPI Stat Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Complaints"
          value={stats?.total ?? '—'}
          icon={FileText}
          accent="navy"
          trend="All recorded civic reports"
        />
        <StatCard
          label="Pending Complaints"
          value={stats?.pendingCount ?? '—'}
          icon={Clock}
          accent="amber"
          trend={`${stats?.inProgressCount ?? 0} currently in progress`}
        />
        <StatCard
          label="Resolved Complaints"
          value={stats?.resolvedCount ?? '—'}
          icon={CheckCircle2}
          accent="green"
          trend={`${stats?.resolutionRate ?? 0}% resolution rate`}
        />
        <StatCard
          label="Avg Resolution Time"
          value={stats?.avgResolutionHours ? `${stats.avgResolutionHours}h` : '24.0h'}
          icon={Timer}
          accent="blue"
          trend="Measured from report to closure"
        />
      </section>

      {/* Charts + Quick Actions */}
      <section className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-[#172B4D] text-base">Complaint Statistics by Category</h2>
              <p className="text-xs text-slate-500">Live breakdown across municipal departments</p>
            </div>
          </div>
          {categoryData.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-sm text-slate-400">
              No category data available yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#1769D2" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="font-bold text-[#172B4D] text-base">Status Distribution</h2>
            <p className="text-xs text-slate-500">Current lifecycle snapshot</p>
          </div>
          {statusDist.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-sm text-slate-400">No data</div>
          ) : (
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusDist} dataKey="value" nameKey="name" innerRadius={42} outerRadius={70} paddingAngle={3}>
                    {statusDist.map((_, i) => (
                      <Cell key={i} fill={DIST_COLORS[i % DIST_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
            <Link to="/track" className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-50 hover:bg-slate-100 font-semibold text-[#172B4D]">
              <Search className="w-3.5 h-3.5 text-[#1769D2]" /> Track Code
            </Link>
            <Link to="/explore" className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-50 hover:bg-slate-100 font-semibold text-[#172B4D]">
              <Users className="w-3.5 h-3.5 text-[#16A36A]" /> Community
            </Link>
          </div>
        </div>
      </section>

      {/* Recent Complaints */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-[#172B4D] text-lg">Recent Complaints</h2>
            <p className="text-xs text-slate-500">Latest community reports and their live verification status</p>
          </div>
          <Link to="/explore" className="inline-flex items-center gap-1 text-xs font-bold text-[#1769D2] hover:underline">
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {isLoading ? (
          <CardSkeleton count={3} />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {complaints.slice(0, 6).map((c) => (
              <Link
                key={c.id}
                to={`/complaints/${c.id}`}
                className="group bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md hover:border-[#1769D2]/40 transition-all flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-xs font-bold text-[#1769D2]">{c.code}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  <h3 className="font-bold text-[#172B4D] group-hover:text-[#1769D2] transition-colors line-clamp-1">
                    {c.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0" /> {c.area} • {c.category}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#172B4D]">
                    <ThumbsUp className="w-3.5 h-3.5 text-[#1769D2]" /> {c.voteCount}
                  </span>
                  <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
