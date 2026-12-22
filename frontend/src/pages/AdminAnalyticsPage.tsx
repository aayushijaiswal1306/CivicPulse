import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  FileText, Clock, Wrench, CheckCircle2, Timer, TrendingUp, Users, Flame
} from 'lucide-react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
  PieChart, Pie, Cell, BarChart, Bar
} from 'recharts';
import { apiFetch } from '../api/client';
import type { AnalyticsSummary, UserSummary } from '../types';
import { StatCard } from '../components/StatCard';

const DONUT_COLORS = ['#F2A900', '#2878D0', '#16A36A', '#E5484D'];

export function AdminAnalyticsPage() {
  const [range, setRange] = useState<7 | 30 | 90>(30);

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: () => apiFetch<AnalyticsSummary>('/analytics/summary')
  });

  const { data: users = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => apiFetch<UserSummary[]>('/auth/users')
  });

  if (isLoading || !analytics) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200" />
          ))}
        </div>
        <div className="h-72 bg-white rounded-2xl border border-slate-200" />
      </div>
    );
  }

  const trendSlice = (analytics.trends || []).slice(-range);
  const statusDonut = [
    { name: 'Pending', value: analytics.pendingCount },
    { name: 'In Progress', value: analytics.inProgressCount },
    { name: 'Resolved', value: analytics.resolvedCount },
    { name: 'Reopened', value: analytics.reopenedCount }
  ].filter((d) => d.value > 0);

  const wardData = Object.entries(analytics.byArea || {})
    .map(([ward, count]) => ({ ward, count }))
    .sort((a, b) => b.count - a.count);

  const monthlyData = Object.entries(analytics.monthly || {}).map(([month, count]) => ({
    month,
    count
  }));

  return (
    <div className="space-y-6">
      {/* Header + Date Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172B4D]">Enterprise Civic Analytics</h1>
          <p className="text-sm text-slate-500">Live municipal performance metrics computed directly from database records.</p>
        </div>
        <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-xs">
          {([7, 30, 90] as const).map((d) => (
            <button
              key={d}
              onClick={() => setRange(d)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                range === d ? 'bg-[#0B2545] text-white' : 'text-slate-600 hover:text-[#172B4D]'
              }`}
            >
              Last {d} Days
            </button>
          ))}
        </div>
      </div>

      {/* 5 Top Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Total Complaints" value={analytics.total} icon={FileText} accent="navy" />
        <StatCard label="Pending" value={analytics.pendingCount} icon={Clock} accent="amber" />
        <StatCard label="In Progress" value={analytics.inProgressCount} icon={Wrench} accent="blue" />
        <StatCard
          label="Resolved"
          value={analytics.resolvedCount}
          icon={CheckCircle2}
          accent="green"
          trend={`${analytics.resolutionRate}% resolution rate`}
        />
        <StatCard
          label="Avg Resolution"
          value={analytics.avgResolutionHours ? `${analytics.avgResolutionHours}h` : '0h'}
          icon={Timer}
          accent="blue"
        />
      </div>

      {/* A. Complaint Trends + B. Status Distribution */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-[#172B4D] text-base flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#1769D2]" /> Complaint Trends (Last {range} Days)
              </h2>
              <p className="text-xs text-slate-500">Reported vs. Resolved complaints over time</p>
            </div>
          </div>
          {trendSlice.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">
              Insufficient trend data for this range.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendSlice}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="reported" name="Reported" stroke="#1769D2" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#16A36A" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="font-bold text-[#172B4D] text-base">Status Distribution</h2>
            <p className="text-xs text-slate-500">Percentages &amp; totals across lifecycle</p>
          </div>
          {statusDonut.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-sm text-slate-400">No complaints yet.</div>
          ) : (
            <>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusDonut} dataKey="value" nameKey="name" innerRadius={48} outerRadius={76} paddingAngle={3}>
                      {statusDonut.map((_, i) => (
                        <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
                {statusDonut.map((d, i) => (
                  <div key={d.name} className="flex items-center justify-between px-2 py-1 rounded bg-slate-50">
                    <span className="flex items-center gap-1.5 font-medium text-slate-600">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: DONUT_COLORS[i % DONUT_COLORS.length] }} />
                      {d.name}
                    </span>
                    <span className="font-bold text-[#172B4D]">
                      {d.value} ({analytics.total ? Math.round((d.value * 100) / analytics.total) : 0}%)
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* C. Department-wise Performance + D. Ward-wise Distribution */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <h2 className="font-bold text-[#172B4D] text-base">Department-wise Performance</h2>
          <p className="text-xs text-slate-500 mb-4">Assigned, resolved, and pending complaints per department</p>
          {analytics.byDepartment.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-sm text-slate-400">
              No department assignments recorded yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.byDepartment}>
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
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <h2 className="font-bold text-[#172B4D] text-base">Ward-wise Complaint Distribution</h2>
          <p className="text-xs text-slate-500 mb-4">Highlighting wards with the highest complaint volume</p>
          {wardData.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-sm text-slate-400">
              No ward data recorded yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={wardData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="ward" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Complaints" fill="#0B2545" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* E. Resolution Performance & Monthly Trends + User Management */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div>
            <h2 className="font-bold text-[#172B4D] text-base">Monthly Resolution Trends</h2>
            <p className="text-xs text-slate-500">Overall resolution rate: <strong>{analytics.resolutionRate}%</strong></p>
          </div>
          {monthlyData.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-sm text-slate-400">No monthly data yet.</div>
          ) : (
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" name="Reports" fill="#1769D2" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
          <h2 className="font-bold text-[#172B4D] text-base flex items-center gap-2">
            <Users className="w-4 h-4 text-[#1769D2]" /> Registered Platform Users ({users.length})
          </h2>
          <div className="overflow-x-auto max-h-56">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2">Ward</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2 pr-3 font-semibold text-[#172B4D]">{u.name}</td>
                    <td className="py-2 pr-3">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-bold text-[#0B2545]">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-2 text-slate-500">{u.ward || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Recurring Problem Detection & Hotspot Map */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        <div>
          <h2 className="font-bold text-[#172B4D] text-base flex items-center gap-2">
            <Flame className="w-5 h-5 text-[#E5484D]" /> Recurring Problem Detection &amp; Hotspots ({analytics.recurring.length})
          </h2>
          <p className="text-xs text-slate-500">Repeated complaints grouped by area and category</p>
        </div>

        {analytics.recurring.length === 0 ? (
          <p className="text-sm text-slate-500">No recurring hotspots detected yet.</p>
        ) : (
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="h-64 rounded-xl overflow-hidden border border-slate-200">
              <MapContainer center={[12.9716, 77.5946]} zoom={12} className="h-full w-full z-0">
                <TileLayer
                  attribution="&copy; OpenStreetMap"
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {analytics.recurring.map((r, i) => (
                  <CircleMarker
                    key={i}
                    center={[r.lat || 12.9716, r.lng || 77.5946]}
                    radius={10 + r.count * 2}
                    pathOptions={{ color: '#E5484D', fillColor: '#E5484D', fillOpacity: 0.45 }}
                  >
                    <Popup>
                      <div className="text-xs">
                        <p className="font-bold">{r.area} — {r.category}</p>
                        <p>{r.count} repeated complaints</p>
                      </div>
                    </Popup>
                  </CircleMarker>
                ))}
              </MapContainer>
            </div>

            <div className="space-y-2.5">
              {analytics.recurring.map((r, i) => (
                <div key={i} className="p-3.5 rounded-xl bg-red-50/60 border border-[#E5484D]/20 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-sm text-[#172B4D]">{r.area}</p>
                    <p className="text-xs text-slate-600">{r.category}</p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#E5484D] text-white text-xs font-bold">
                    {r.count} Reports
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
