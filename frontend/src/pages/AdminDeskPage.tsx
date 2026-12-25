import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard, FileText, Users, ShieldCheck, AlertTriangle, BarChart3,
  Map as MapIcon, LogOut, Bell, Send, X, CheckCircle2, RotateCcw,
  RefreshCw, Search, Shield, Menu, Clock, Wrench, UserCheck, Copy
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
  PieChart, Pie, Cell
} from 'recharts';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { apiFetch, resolveFileUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type {
  AnalyticsSummary, ComplaintView, EscalationRecord,
  NotificationItem, OfficerPerformanceSummary, Priority, UserSummary
} from '../types';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { CivicConnectLogo } from '../components/CivicConnectLogo';

type AdminTab = 'overview' | 'complaints' | 'officers' | 'verify' | 'escalations' | 'analytics' | 'map';

const DEPARTMENTS = ['PWD Roads', 'SWM Solid Waste', 'BESCOM Electrical', 'BWSSB Drainage'];
const PIE_COLORS = ['#F2A900', '#1769D2', '#16A36A', '#E5484D'];

export function AdminDeskPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileMenu, setMobileMenu] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [wardFilter, setWardFilter] = useState('ALL');
  const [prioFilter, setPrioFilter] = useState('ALL');

  // Modals
  const [assignTarget, setAssignTarget] = useState<ComplaintView | null>(null);
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [fieldOfficerId, setFieldOfficerId] = useState<number>(0);
  const [priority, setPriority] = useState<Priority>('HIGH');
  const [slaDays, setSlaDays] = useState<number>(2);
  const [instructions, setInstructions] = useState('');

  const [rejectTarget, setRejectTarget] = useState<ComplaintView | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const [workRejectTarget, setWorkRejectTarget] = useState<ComplaintView | null>(null);
  const [workRejectReason, setWorkRejectReason] = useState('');

  const [notifOpen, setNotifOpen] = useState(false);

  const { data: complaints = [] } = useQuery({
    queryKey: ['admin-all-complaints'],
    queryFn: () => apiFetch<ComplaintView[]>('/complaints')
  });

  const { data: officers = [] } = useQuery({
    queryKey: ['field-officers'],
    queryFn: () => apiFetch<UserSummary[]>('/auth/officers')
  });

  const { data: analytics } = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: () => apiFetch<AnalyticsSummary>('/analytics/summary')
  });

  const { data: officerPerf } = useQuery({
    queryKey: ['officer-performance'],
    queryFn: () => apiFetch<OfficerPerformanceSummary>('/analytics/officer-performance')
  });

  const { data: escalations = [] } = useQuery({
    queryKey: ['admin-escalations'],
    queryFn: () => apiFetch<EscalationRecord[]>('/escalations')
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['admin-notifications'],
    queryFn: () => apiFetch<NotificationItem[]>('/notifications')
  });

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ['admin-all-complaints'] });
    qc.invalidateQueries({ queryKey: ['analytics-summary'] });
    qc.invalidateQueries({ queryKey: ['officer-performance'] });
    qc.invalidateQueries({ queryKey: ['admin-escalations'] });
    qc.invalidateQueries({ queryKey: ['admin-notifications'] });
  };

  const verifyAdminMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/complaints/${id}/verify-admin`, { method: 'POST' }),
    onSuccess: refreshAll
  });

  const assignMutation = useMutation({
    mutationFn: () => {
      if (!assignTarget) throw new Error('No target');
      const officerId = fieldOfficerId || officers[0]?.id;
      return apiFetch(`/complaints/${assignTarget.id}/assign`, {
        method: 'POST',
        body: JSON.stringify({ fieldOfficerId: officerId, department, priority, slaDays, instructions })
      });
    },
    onSuccess: () => {
      setAssignTarget(null);
      setInstructions('');
      refreshAll();
    }
  });

  const rejectMutation = useMutation({
    mutationFn: () => {
      if (!rejectTarget) throw new Error('No target');
      return apiFetch(`/complaints/${rejectTarget.id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: rejectReason })
      });
    },
    onSuccess: () => {
      setRejectTarget(null);
      setRejectReason('');
      refreshAll();
    }
  });

  const adminVerifyWorkMutation = useMutation({
    mutationFn: ({ id, approved, reason }: { id: number; approved: boolean; reason?: string }) =>
      apiFetch(`/complaints/${id}/admin-verify-work`, {
        method: 'POST',
        body: JSON.stringify({ approved, reason })
      }),
    onSuccess: () => {
      setWorkRejectTarget(null);
      setWorkRejectReason('');
      refreshAll();
    }
  });

  const remindMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/complaints/${id}/remind`, { method: 'POST' }),
    onSuccess: refreshAll
  });

  const runEscalationMutation = useMutation({
    mutationFn: () => apiFetch('/escalations/run', { method: 'POST' }),
    onSuccess: refreshAll
  });

  const now = Date.now();
  const newComplaints = complaints.filter((c) => c.status === 'SUBMITTED');
  const pendingComplaints = complaints.filter(
    (c) => c.status === 'SUBMITTED' || c.status === 'UNDER_REVIEW' || c.status === 'ASSIGNED' || c.status === 'REOPENED'
  );
  const inProgressComplaints = complaints.filter((c) => c.status === 'IN_PROGRESS');
  const resolvedComplaints = complaints.filter(
    (c) => c.status === 'CLOSED' || c.status === 'AWAITING_VERIFICATION'
  );
  const overdueComplaints = complaints.filter(
    (c) => c.deadline && new Date(c.deadline).getTime() < now && c.status !== 'CLOSED' && c.status !== 'AWAITING_VERIFICATION'
  );
  const awaitingWorkVerification = complaints.filter((c) => c.status === 'AWAITING_VERIFICATION');
  const reopenedComplaints = complaints.filter((c) => c.status === 'REOPENED');

  const categories = Array.from(new Set(complaints.map((c) => c.category)));
  const wards = Array.from(new Set(complaints.map((c) => c.area)));

  // Duplicate detection helper: same area + category with >1 active complaint
  const dupKeys = new Set<string>();
  const keyCounts: Record<string, number> = {};
  complaints.forEach((c) => {
    const k = `${c.area}||${c.category}`;
    keyCounts[k] = (keyCounts[k] || 0) + 1;
    if (keyCounts[k] >= 2) dupKeys.add(k);
  });

  const filteredComplaints = complaints.filter((c) => {
    if (catFilter !== 'ALL' && c.category !== catFilter) return false;
    if (wardFilter !== 'ALL' && c.area !== wardFilter) return false;
    if (prioFilter !== 'ALL' && c.priority !== prioFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.area.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems: Array<{ key: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { key: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
    { key: 'complaints', label: 'Complaint Management', icon: FileText, badge: newComplaints.length },
    { key: 'officers', label: 'Field Officers', icon: Users, badge: officers.length },
    { key: 'verify', label: 'Resolution Verification', icon: ShieldCheck, badge: awaitingWorkVerification.length },
    { key: 'escalations', label: 'Escalations & Overdue', icon: AlertTriangle, badge: overdueComplaints.length },
    { key: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
    { key: 'map', label: 'Jurisdiction Map', icon: MapIcon }
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#172B4D] flex">
      {/* Dedicated Government Admin Sidebar */}
      <aside className="hidden lg:flex flex-col w-68 fixed inset-y-0 left-0 bg-[#0B2545] text-white z-40">
        <div className="px-5 py-4 border-b border-white/10 flex flex-col items-center">
          <CivicConnectLogo variant="light" layout="stacked" />
          <span className="mt-2 px-2.5 py-0.5 rounded-full bg-[#1769D2]/30 border border-[#1769D2] text-[10px] font-bold uppercase tracking-wider text-blue-200">
            Municipal Officer Portal
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[44px] ${
                tab === item.key
                  ? 'bg-[#1769D2] text-white shadow-sm'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <item.icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-white/15 text-[11px] font-bold">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-[#E5484D]/20 hover:text-white min-h-[44px]"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenu && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#0B2545]/60" onClick={() => setMobileMenu(false)} />
          <aside className="relative w-72 bg-[#0B2545] text-white h-full z-10 flex flex-col p-4 space-y-2">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <span className="font-bold text-sm flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#1769D2]" /> Municipal HQ
              </span>
              <button onClick={() => setMobileMenu(false)}><X className="w-5 h-5" /></button>
            </div>
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => {
                  setTab(item.key);
                  setMobileMenu(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium ${
                  tab === item.key ? 'bg-[#1769D2] text-white' : 'text-slate-300'
                }`}
              >
                <span className="flex items-center gap-2.5"><item.icon className="w-4 h-4" /> {item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-white/15 text-xs">{item.badge}</span>
                )}
              </button>
            ))}
            <button onClick={handleLogout} className="mt-auto flex items-center gap-2 px-3 py-2.5 text-sm text-red-300">
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-68 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileMenu(true)} className="lg:hidden p-2 rounded-lg hover:bg-slate-100">
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-extrabold text-sm sm:text-base text-[#0B2545]">
                Municipal Administration Command Center
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Officer: {user?.name} • Solved: {officerPerf?.municipalSolvedPercent ?? 0}% • Pending: {officerPerf?.municipalPendingPercent ?? 0}%
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 relative">
            <button
              onClick={() => setNotifOpen(!notifOpen)}
              className="relative p-2 rounded-xl hover:bg-slate-100 text-slate-600"
              aria-label="Admin notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#E5484D] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 p-3 space-y-2 max-h-72 overflow-y-auto">
                <p className="font-bold text-xs text-[#0B2545] border-b pb-2">HQ Alerts</p>
                {notifications.slice(0, 6).map((n) => (
                  <div key={n.id} className="text-xs p-2 rounded-lg bg-[#F5F8FC]">
                    <p className="font-medium text-[#172B4D]">{n.message}</p>
                    <span className="text-[10px] text-slate-400">{new Date(n.createdAt).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </header>

        <main className="p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
          {/* 1. DASHBOARD OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              {/* Solved vs Pending Percentage Banner */}
              <div className="bg-[#0B2545] text-white rounded-2xl p-6 grid md:grid-cols-3 gap-6 items-center">
                <div className="md:col-span-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">Municipal Performance</p>
                  <h2 className="text-2xl font-extrabold mt-1">
                    {officerPerf?.municipalSolvedPercent ?? 0}% Solved Cases • {officerPerf?.municipalPendingPercent ?? 0}% Pending Cases
                  </h2>
                  <p className="text-xs text-slate-300 mt-1">
                    Real-time grievance resolution across {officerPerf?.totalOfficers ?? officers.length} registered field officers and {wards.length} municipal wards.
                  </p>
                </div>
                <div className="bg-white/10 rounded-xl p-4 space-y-2">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-emerald-300">Solved: {officerPerf?.municipalSolvedPercent ?? 0}%</span>
                    <span className="text-amber-300">Pending: {officerPerf?.municipalPendingPercent ?? 0}%</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-amber-400/40 overflow-hidden">
                    <div
                      className="h-full bg-[#16A36A]"
                      style={{ width: `${officerPerf?.municipalSolvedPercent ?? 0}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* 8 Dashboard Overview KPIs */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Complaints', val: complaints.length, icon: FileText, color: 'text-[#0B2545] bg-slate-100' },
                  { label: 'New Complaints', val: newComplaints.length, icon: Bell, color: 'text-[#1769D2] bg-blue-50' },
                  { label: 'Pending Complaints', val: pendingComplaints.length, icon: Clock, color: 'text-[#B47B00] bg-amber-50' },
                  { label: 'In Progress', val: inProgressComplaints.length, icon: Wrench, color: 'text-[#2878D0] bg-sky-50' },
                  { label: 'Resolved Complaints', val: resolvedComplaints.length, icon: CheckCircle2, color: 'text-[#16A36A] bg-emerald-50' },
                  { label: 'Overdue Complaints', val: overdueComplaints.length, icon: AlertTriangle, color: 'text-[#E5484D] bg-red-50' },
                  { label: 'Total Field Officers', val: officerPerf?.totalOfficers ?? officers.length, icon: Users, color: 'text-[#0B2545] bg-slate-100' },
                  { label: 'Active Field Officers', val: officerPerf?.activeOfficers ?? officers.length, icon: UserCheck, color: 'text-[#16A36A] bg-emerald-50' }
                ].map((k) => (
                  <div key={k.label} className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-slate-500">{k.label}</p>
                      <p className="text-2xl font-extrabold text-[#0B2545] mt-1">{k.val}</p>
                    </div>
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${k.color}`}>
                      <k.icon className="w-5 h-5" />
                    </div>
                  </div>
                ))}
              </div>

              {/* Quick Triage & Verification Preview */}
              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-[#0B2545]">New Complaints Needing Triage ({newComplaints.length})</h3>
                    <button onClick={() => setTab('complaints')} className="text-xs font-bold text-[#1769D2] hover:underline">
                      Manage All →
                    </button>
                  </div>
                  {newComplaints.slice(0, 4).map((c) => (
                    <div key={c.id} className="p-3 rounded-xl bg-[#F5F8FC] border border-slate-200 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-[#0B2545] truncate">
                          {c.code} • {c.title}
                          {c.reportedByOfficer && (
                            <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-100 text-[#B47B00] text-[10px]">
                              Field Inspection
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-500">{c.area} • {c.category}</p>
                      </div>
                      <button
                        onClick={() => {
                          setAssignTarget(c);
                          if (officers[0]) setFieldOfficerId(officers[0].id);
                        }}
                        className="shrink-0 px-3 py-1.5 rounded-lg bg-[#1769D2] text-white text-xs font-bold"
                      >
                        Assign
                      </button>
                    </div>
                  ))}
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-[#0B2545]">Awaiting HQ Work Verification ({awaitingWorkVerification.length})</h3>
                    <button onClick={() => setTab('verify')} className="text-xs font-bold text-[#16A36A] hover:underline">
                      Verify All →
                    </button>
                  </div>
                  {awaitingWorkVerification.slice(0, 4).map((c) => (
                    <div key={c.id} className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-[#0B2545] truncate">{c.code} • {c.title}</p>
                        <p className="text-[11px] text-slate-500">Officer: {c.officerName || 'Field Crew'}</p>
                      </div>
                      <button
                        onClick={() => setTab('verify')}
                        className="shrink-0 px-3 py-1.5 rounded-lg bg-[#16A36A] text-white text-xs font-bold"
                      >
                        Inspect
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. COMPLAINT MANAGEMENT & TASK ASSIGNMENT */}
          {tab === 'complaints' && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search code, title, address..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
                <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                  <option value="ALL">All Categories</option>
                  {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                </select>
                <select value={wardFilter} onChange={(e) => setWardFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                  <option value="ALL">All Wards</option>
                  {wards.map((w) => <option key={w} value={w}>{w}</option>)}
                </select>
                <select value={prioFilter} onChange={(e) => setPrioFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                  <option value="ALL">All Priorities</option>
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F5F8FC] text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="p-3.5">Complaint</th>
                        <th className="p-3.5">Ward / Category</th>
                        <th className="p-3.5">Priority</th>
                        <th className="p-3.5">Status</th>
                        <th className="p-3.5">Assigned Officer</th>
                        <th className="p-3.5">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredComplaints.map((c) => {
                        const isDup = dupKeys.has(`${c.area}||${c.category}`);
                        return (
                          <tr key={c.id} className="hover:bg-slate-50/70">
                            <td className="p-3.5 max-w-xs">
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-[#1769D2]">{c.code}</span>
                                {isDup && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 text-[#B47B00] text-[10px] font-bold">
                                    <Copy className="w-3 h-3" /> Possible Repeat
                                  </span>
                                )}
                                {c.reportedByOfficer && (
                                  <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[#1769D2] text-[10px] font-bold">
                                    Officer Report
                                  </span>
                                )}
                              </div>
                              <p className="font-bold text-[#0B2545] mt-0.5">{c.title}</p>
                              <p className="text-[11px] text-slate-500 truncate">{c.address}</p>
                            </td>
                            <td className="p-3.5">
                              <p className="font-semibold">{c.area}</p>
                              <p className="text-slate-500">{c.category}</p>
                            </td>
                            <td className="p-3.5"><PriorityBadge priority={c.priority} /></td>
                            <td className="p-3.5"><StatusBadge status={c.status} /></td>
                            <td className="p-3.5">
                              <p className="font-semibold">{c.officerName || 'Unassigned'}</p>
                              <p className="text-[11px] text-slate-400">{c.department || '—'}</p>
                            </td>
                            <td className="p-3.5">
                              <div className="flex flex-wrap gap-1.5">
                                {c.status === 'SUBMITTED' && (
                                  <button
                                    onClick={() => verifyAdminMutation.mutate(c.id)}
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-[#16A36A] font-bold hover:bg-emerald-100"
                                  >
                                    Verify
                                  </button>
                                )}
                                {c.status !== 'CLOSED' && (
                                  <button
                                    onClick={() => {
                                      setAssignTarget(c);
                                      setFieldOfficerId(c.officerId || officers[0]?.id || 0);
                                      setDepartment(c.department || DEPARTMENTS[0]);
                                      setPriority(c.priority);
                                      setInstructions(c.instructions || '');
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-[#1769D2] text-white font-bold"
                                  >
                                    {c.officerId ? 'Reassign' : 'Assign'}
                                  </button>
                                )}
                                {c.status !== 'CLOSED' && (
                                  <button
                                    onClick={() => setRejectTarget(c)}
                                    className="px-2.5 py-1.5 rounded-lg border border-[#E5484D]/40 text-[#E5484D] font-bold hover:bg-red-50"
                                  >
                                    Reject
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. FIELD OFFICER MANAGEMENT */}
          {tab === 'officers' && (
            <div className="grid sm:grid-cols-2 gap-5">
              {(officerPerf?.officers || []).map((o) => (
                <div key={o.officerId} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold text-lg text-[#0B2545]">{o.name}</h3>
                      <p className="text-xs text-slate-500">{o.email} • {o.ward}</p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      o.available ? 'bg-emerald-50 text-[#16A36A]' : 'bg-amber-50 text-[#B47B00]'
                    }`}>
                      {o.available ? 'Available' : 'High Load'}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center bg-[#F5F8FC] p-3 rounded-xl">
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase">Assigned</p>
                      <p className="font-extrabold text-base text-[#0B2545]">{o.totalAssigned}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase">Solved</p>
                      <p className="font-extrabold text-base text-[#16A36A]">{o.completed}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase">Pending</p>
                      <p className="font-extrabold text-base text-[#F2A900]">{o.pending}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase">Overdue</p>
                      <p className="font-extrabold text-base text-[#E5484D]">{o.overdue}</p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-[#16A36A]">Solved: {o.solvedPercent}%</span>
                      <span className="text-[#B47B00]">Pending: {o.pendingPercent}%</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-amber-100 overflow-hidden">
                      <div className="h-full bg-[#16A36A]" style={{ width: `${o.solvedPercent}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 4. RESOLUTION VERIFICATION (L2 HQ APPROVAL / REJECTION) */}
          {tab === 'verify' && (
            <div className="space-y-5">
              <h2 className="font-bold text-lg text-[#0B2545]">
                Field Officer Work Pending Municipal Verification ({awaitingWorkVerification.length})
              </h2>
              {awaitingWorkVerification.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                  No field resolutions awaiting verification.
                </div>
              ) : (
                awaitingWorkVerification.map((c) => {
                  const beforeUrl = resolveFileUrl(c.images.find((i) => i.type === 'before' || i.type === 'report')?.url);
                  const afterUrl = resolveFileUrl(c.images.find((i) => i.type === 'after')?.url);
                  const latestUpdate = c.updates[0];
                  return (
                    <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs font-bold text-[#1769D2]">{c.code}</span>
                          <h3 className="font-bold text-lg text-[#0B2545]">{c.title}</h3>
                          <p className="text-xs text-slate-500">
                            {c.area} • Officer: <strong>{c.officerName}</strong> • Dept: <strong>{c.department}</strong>
                          </p>
                        </div>
                        <StatusBadge status={c.status} />
                      </div>

                      {latestUpdate && (
                        <div className="p-3 rounded-xl bg-[#F5F8FC] text-xs text-[#172B4D]">
                          <strong>Officer Remarks:</strong> {latestUpdate.note || 'Completed'}
                          {latestUpdate.contractor && ` • Contractor: ${latestUpdate.contractor} • Materials: ${latestUpdate.materials}`}
                        </div>
                      )}

                      <BeforeAfterSlider beforeUrl={beforeUrl} afterUrl={afterUrl} />

                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={() => adminVerifyWorkMutation.mutate({ id: c.id, approved: true })}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#16A36A] text-white font-bold text-xs min-h-[42px]"
                        >
                          <CheckCircle2 className="w-4 h-4" /> Approve &amp; Mark Resolved
                        </button>
                        <button
                          onClick={() => setWorkRejectTarget(c)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E5484D] text-white font-bold text-xs min-h-[42px]"
                        >
                          <RotateCcw className="w-4 h-4" /> Reject &amp; Return to Officer
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* 5. ESCALATION MANAGEMENT */}
          {tab === 'escalations' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold text-lg text-[#0B2545]">
                  Overdue Tasks ({overdueComplaints.length}) &amp; Reopened ({reopenedComplaints.length})
                </h2>
                <button
                  onClick={() => runEscalationMutation.mutate()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1769D2] text-white text-xs font-bold"
                >
                  <RefreshCw className="w-4 h-4" /> Run Auto-Escalation Scan
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {overdueComplaints.map((c) => (
                  <div key={c.id} className="bg-white rounded-2xl border border-[#E5484D]/30 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-[#E5484D]">{c.code} (OVERDUE)</span>
                      <StatusBadge status={c.status} />
                    </div>
                    <p className="font-bold text-sm text-[#0B2545]">{c.title}</p>
                    <p className="text-xs text-slate-500">
                      Assigned: {c.officerName || 'Unassigned'} • Deadline: {c.deadline ? new Date(c.deadline).toLocaleString() : '—'}
                    </p>
                    <button
                      onClick={() => remindMutation.mutate(c.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B2545] text-white text-xs font-bold"
                    >
                      <Bell className="w-3.5 h-3.5" /> Send Reminder to Officer
                    </button>
                  </div>
                ))}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                <h3 className="font-bold text-[#0B2545]">Escalation Audit Log ({escalations.length})</h3>
                {escalations.map((e) => (
                  <div key={e.id} className="p-3 rounded-xl bg-red-50/70 text-xs flex justify-between">
                    <span><strong>Tier {e.escalationTier} ({e.escalatedTo})</strong> — Complaint #{e.complaintId}: {e.reason}</span>
                    <span className="text-slate-400">{new Date(e.escalatedAt).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. ANALYTICS & REPORTS */}
          {tab === 'analytics' && analytics && (
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <h3 className="font-bold text-[#0B2545] mb-4">Department Performance</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.byDepartment}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="department" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="resolved" name="Resolved" fill="#16A36A" />
                      <Bar dataKey="pending" name="Pending" fill="#F2A900" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <h3 className="font-bold text-[#0B2545] mb-4">Ward-wise Distribution</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={Object.entries(analytics.byArea).map(([ward, count]) => ({ ward, count }))}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="ward" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" name="Complaints" fill="#1769D2" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <h3 className="font-bold text-[#0B2545] mb-4">Status Breakdown</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Pending', value: analytics.pendingCount },
                          { name: 'In Progress', value: analytics.inProgressCount },
                          { name: 'Resolved', value: analytics.resolvedCount },
                          { name: 'Reopened', value: analytics.reopenedCount }
                        ].filter((d) => d.value > 0)}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={45}
                        outerRadius={80}
                        label
                      >
                        {PIE_COLORS.map((col, idx) => <Cell key={idx} fill={col} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <h3 className="font-bold text-[#0B2545]">Summary Report Metrics</h3>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#F5F8FC]">
                    <p className="text-slate-500">Resolution Rate</p>
                    <p className="text-xl font-extrabold text-[#16A36A]">{analytics.resolutionRate}%</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F5F8FC]">
                    <p className="text-slate-500">Avg Resolution Time</p>
                    <p className="text-xl font-extrabold text-[#1769D2]">{analytics.avgResolutionHours}h</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F5F8FC]">
                    <p className="text-slate-500">Municipal Solved %</p>
                    <p className="text-xl font-extrabold text-[#16A36A]">{officerPerf?.municipalSolvedPercent ?? 0}%</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F5F8FC]">
                    <p className="text-slate-500">Municipal Pending %</p>
                    <p className="text-xl font-extrabold text-[#F2A900]">{officerPerf?.municipalPendingPercent ?? 0}%</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 7. JURISDICTION MAP */}
          {tab === 'map' && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs h-[540px]">
              <MapContainer center={[12.9716, 77.5946]} zoom={12} className="h-full w-full z-0">
                <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                {complaints.map((c) => (
                  <Marker key={c.id} position={[c.lat || 12.9716, c.lng || 77.5946]}>
                    <Popup>
                      <div className="text-xs space-y-1">
                        <p className="font-bold">{c.code}: {c.title}</p>
                        <p>{c.area} • {c.status}</p>
                        <p>Officer: {c.officerName || 'Unassigned'}</p>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>
          )}
        </main>
      </div>

      {/* Assign / Reassign Modal */}
      {assignTarget && (
        <div className="fixed inset-0 z-50 bg-[#0B2545]/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-[#0B2545]">Assign Task ({assignTarget.code})</h3>
              <button onClick={() => setAssignTarget(null)}><X className="w-5 h-5" /></button>
            </div>
            <select value={department} onChange={(e) => setDepartment(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select value={fieldOfficerId} onChange={(e) => setFieldOfficerId(Number(e.target.value))} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              {officers.map((o) => <option key={o.id} value={o.id}>{o.name} ({o.ward})</option>)}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
              <select value={slaDays} onChange={(e) => setSlaDays(Number(e.target.value))} className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
                <option value={1}>1 Day SLA</option>
                <option value={2}>2 Days SLA</option>
                <option value={3}>3 Days SLA</option>
                <option value={5}>5 Days SLA</option>
              </select>
            </div>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Instructions for Field Officer (e.g., safety gear, equipment, contact notes)..."
              rows={3}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <button
              onClick={() => assignMutation.mutate()}
              disabled={assignMutation.isPending}
              className="w-full py-3 rounded-xl bg-[#1769D2] text-white font-bold text-sm"
            >
              <Send className="w-4 h-4 inline mr-1.5" />
              {assignMutation.isPending ? 'Assigning...' : 'Confirm Assignment'}
            </button>
          </div>
        </div>
      )}

      {/* Reject Complaint Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-[#0B2545]/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-[#0B2545]">Reject Complaint ({rejectTarget.code})</h3>
              <button onClick={() => setRejectTarget(null)}><X className="w-5 h-5" /></button>
            </div>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason for rejecting invalid/duplicate complaint..."
              rows={3}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <button
              onClick={() => rejectMutation.mutate()}
              disabled={!rejectReason.trim()}
              className="w-full py-3 rounded-xl bg-[#E5484D] text-white font-bold text-sm disabled:opacity-50"
            >
              Confirm Rejection
            </button>
          </div>
        </div>
      )}

      {/* Reject Officer Work Modal */}
      {workRejectTarget && (
        <div className="fixed inset-0 z-50 bg-[#0B2545]/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-[#0B2545]">Return Work for Correction ({workRejectTarget.code})</h3>
              <button onClick={() => setWorkRejectTarget(null)}><X className="w-5 h-5" /></button>
            </div>
            <textarea
              value={workRejectReason}
              onChange={(e) => setWorkRejectReason(e.target.value)}
              placeholder="Explain what needs correction..."
              rows={3}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <button
              onClick={() => adminVerifyWorkMutation.mutate({ id: workRejectTarget.id, approved: false, reason: workRejectReason })}
              disabled={!workRejectReason.trim()}
              className="w-full py-3 rounded-xl bg-[#E5484D] text-white font-bold text-sm disabled:opacity-50"
            >
              Return to Field Officer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
