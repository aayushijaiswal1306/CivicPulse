import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Megaphone, Clock, CheckCircle2, ArrowRight, MapPin, BarChart2,
  Bell, Check, CheckCheck
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, Legend, PieChart, Pie, Cell
} from 'recharts';
import { apiFetch, resolveFileUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { AnalyticsSummary, ComplaintView, NotificationItem } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { CardSkeleton } from '../components/Skeleton';

const PIE_COLORS = ['#F2A900', '#1769D2', '#16A36A', '#E5484D'];

export function HomePage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [days, setDays] = useState<7 | 30 | 90>(30);

  const { data: stats } = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: () => apiFetch<AnalyticsSummary>('/analytics/summary')
  });

  const { data: complaints = [], isLoading } = useQuery({
    queryKey: ['complaints-public'],
    queryFn: () => apiFetch<ComplaintView[]>('/complaints')
  });

  const { data: myComplaints = [] } = useQuery({
    queryKey: ['my-complaints', user?.id],
    queryFn: () => apiFetch<ComplaintView[]>('/complaints/my'),
    enabled: !!user
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['citizen-dashboard-notifs', user?.id],
    queryFn: () => apiFetch<NotificationItem[]>('/notifications'),
    enabled: !!user
  });

  const readNotifMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/notifications/${id}/read`, { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['citizen-dashboard-notifs'] });
      qc.invalidateQueries({ queryKey: ['unread-count'] });
    }
  });

  const readAllMutation = useMutation({
    mutationFn: () => apiFetch('/notifications/read-all', { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['citizen-dashboard-notifs'] });
      qc.invalidateQueries({ queryKey: ['unread-count'] });
    }
  });

  const trendData = (stats?.trends || []).slice(-days);
  const wardData = stats
    ? Object.entries(stats.byArea).map(([ward, count]) => ({ ward, count }))
    : [];
  const statusPieData = stats
    ? [
        { name: 'Pending', value: stats.pendingCount },
        { name: 'In Progress', value: stats.inProgressCount },
        { name: 'Resolved', value: stats.resolvedCount },
        { name: 'Reopened', value: stats.reopenedCount }
      ].filter((d) => d.value > 0)
    : [];

  const total = stats?.total || 0;
  const solvedPct = total ? Math.round(((stats?.resolvedCount || 0) * 1000) / total) / 10 : 0;
  const pendingPct = total ? Math.round((((total - (stats?.resolvedCount || 0)) * 1000) / total)) / 10 : 0;

  const awaiting = myComplaints.filter((c) => c.status === 'AWAITING_VERIFICATION');

  return (
    <div className="space-y-8">
      {/* SECTION 1 (1st Image): Panoramic City Skyline Banner + 3 KPIs + Statistics + Recent Complaints */}
      <div className="space-y-6">
        <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 shadow-sm min-h-[190px] sm:min-h-[210px] flex items-center">
          <img
            src="/images/city-banner.jpg"
            alt="Modern city skyline and greenery"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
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

        {/* 3 Statistics Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
        </section>

        {/* Complaint Statistics Chart + Recent Complaints */}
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
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="gradRep" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1769D2" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#1769D2" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradRes" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#16A36A" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#16A36A" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="reported" name="Reported" stroke="#1769D2" strokeWidth={2.5} fill="url(#gradRep)" />
                  <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#16A36A" strokeWidth={2.5} fill="url(#gradRes)" />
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
                  const cat = c.category.toLowerCase();
                  const fallback =
                    cat.includes('waste') || cat.includes('sanitation')
                      ? '/images/garbage-before.jpg'
                      : cat.includes('drain') || cat.includes('water')
                      ? '/images/drain-before.jpg'
                      : cat.includes('light')
                      ? '/images/streetlight-before.jpg'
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
                        <img src={resolveFileUrl(thumb)} alt={c.title} className="w-full h-full object-cover" />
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

      {/* SECTION 2 (2nd Image on Scroll): Department Performance, Ward Distribution, Status Breakdown, Summary Metrics */}
      {stats && (
        <section className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
            <h2 className="font-bold text-[#172B4D] text-base mb-4">Department Performance</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.byDepartment}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="department" tick={{ fontSize: 10, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="resolved" name="Resolved" fill="#16A36A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pending" name="Pending" fill="#F2A900" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
            <h2 className="font-bold text-[#172B4D] text-base mb-4">Ward-wise Distribution</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={wardData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="ward" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Complaints" fill="#1769D2" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
            <h2 className="font-bold text-[#172B4D] text-base mb-4">Status Breakdown</h2>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusPieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={78}
                    paddingAngle={3}
                    label
                  >
                    {PIE_COLORS.map((col, idx) => (
                      <Cell key={idx} fill={col} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <h2 className="font-bold text-[#172B4D] text-base">Summary Report Metrics</h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-4 rounded-xl bg-[#F5F8FC]">
                <p className="text-slate-500">Resolution Rate</p>
                <p className="text-2xl font-extrabold text-[#16A36A] mt-1">{stats.resolutionRate}%</p>
              </div>
              <div className="p-4 rounded-xl bg-[#F5F8FC]">
                <p className="text-slate-500">Ongoing (In Progress)</p>
                <p className="text-2xl font-extrabold text-[#1769D2] mt-1">{stats.inProgressCount}</p>
              </div>
              <div className="p-4 rounded-xl bg-[#F5F8FC]">
                <p className="text-slate-500">Solved %</p>
                <p className="text-2xl font-extrabold text-[#16A36A] mt-1">{solvedPct}%</p>
              </div>
              <div className="p-4 rounded-xl bg-[#F5F8FC]">
                <p className="text-slate-500">Pending %</p>
                <p className="text-2xl font-extrabold text-[#F2A900] mt-1">{pendingPct}%</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 3 (3rd Image on Further Scroll): Citizen Verification, Notifications & My Reported Complaints */}
      {user && (
        <section className="space-y-6 pt-2">
          {/* Verification Prompt */}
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

          {/* Citizen Notifications Panel */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-bold text-[#172B4D] text-lg flex items-center gap-2">
                <Bell className="w-5 h-5 text-[#1769D2]" /> My Notifications ({notifications.filter((n) => !n.read).length} unread)
              </h2>
              <div className="flex items-center gap-3">
                {notifications.some((n) => !n.read) && (
                  <button
                    onClick={() => readAllMutation.mutate()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold"
                  >
                    <CheckCheck className="w-3.5 h-3.5" /> Mark All Read
                  </button>
                )}
                <Link to="/notifications" className="text-xs font-bold text-[#1769D2] hover:underline">
                  View All →
                </Link>
              </div>
            </div>

            {notifications.length === 0 ? (
              <p className="text-sm text-slate-500">No notifications yet.</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {notifications.slice(0, 4).map((n) => (
                  <div
                    key={n.id}
                    className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 ${
                      n.read ? 'bg-slate-50 border-slate-200' : 'bg-blue-50/70 border-[#1769D2]/30'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase text-[#1769D2]">{n.type}</span>
                      <Link
                        to={n.complaintId ? `/complaints/${n.complaintId}` : '/notifications'}
                        className="block text-xs font-semibold text-[#172B4D] hover:text-[#1769D2] mt-0.5"
                      >
                        {n.message}
                      </Link>
                      <span className="text-[10px] text-slate-400">{new Date(n.createdAt).toLocaleString()}</span>
                    </div>
                    {!n.read && (
                      <button
                        onClick={() => readNotifMutation.mutate(n.id)}
                        className="shrink-0 p-1.5 rounded-lg bg-[#1769D2] text-white"
                        title="Mark read"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* My Reported Complaints */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-[#172B4D] text-lg">My Reported Complaints ({myComplaints.length})</h2>
              <Link to="/explore" className="text-xs font-bold text-[#1769D2] hover:underline">
                Explore Community Feed →
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {myComplaints.slice(0, 6).map((c) => (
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
          </div>
        </section>
      )}
    </div>
  );
}
