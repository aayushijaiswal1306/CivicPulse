import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard, ClipboardList, Map as MapIcon, PlusCircle, BarChart3,
  Bell, LogOut, Navigation, Phone, CheckCircle2, XCircle, Truck, Play,
  Camera, Wrench, Clock, AlertTriangle, MapPin, X
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { apiFetch, resolveFileUrl, uploadComplaintImage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { ComplaintView, NotificationItem, OfficerPerformanceSummary } from '../types';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import { CivicConnectLogo } from '../components/CivicConnectLogo';

type OfficerTab = 'dashboard' | 'assignments' | 'map' | 'report' | 'performance' | 'notifications';

const CATEGORIES = [
  'Road Damage', 'Garbage and Waste', 'Water Leakage',
  'Drainage Problems', 'Streetlight Issues', 'Public Sanitation', 'Other Community Problems'
];

export function OfficerDeskPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [tab, setTab] = useState<OfficerTab>('dashboard');
  const [filterMode, setFilterMode] = useState<'all' | 'new' | 'active' | 'completed' | 'overdue'>('all');

  // Modals
  const [declineTarget, setDeclineTarget] = useState<ComplaintView | null>(null);
  const [declineReason, setDeclineReason] = useState('');

  const [completeTarget, setCompleteTarget] = useState<ComplaintView | null>(null);
  const [contractor, setContractor] = useState('');
  const [supervisor, setSupervisor] = useState(user?.name || '');
  const [materials, setMaterials] = useState('');
  const [note, setNote] = useState('');
  const [beforePhoto, setBeforePhoto] = useState<File | null>(null);
  const [afterPhoto, setAfterPhoto] = useState<File | null>(null);

  const [progressRemarks, setProgressRemarks] = useState<Record<number, string>>({});

  // Field Inspection Report Form
  const [repTitle, setRepTitle] = useState('');
  const [repCat, setRepCat] = useState(CATEGORIES[0]);
  const [repDesc, setRepDesc] = useState('');
  const [repAddress, setRepAddress] = useState('');
  const [repArea, setRepArea] = useState(user?.ward || 'Ward 42');
  const [repLat, setRepLat] = useState(12.9716);
  const [repLng, setRepLng] = useState(77.6408);
  const [repPhoto, setRepPhoto] = useState<File | null>(null);
  const [repSuccess, setRepSuccess] = useState('');

  const { data: queue = [] } = useQuery({
    queryKey: ['officer-queue', user?.id],
    queryFn: () => apiFetch<ComplaintView[]>('/complaints/officer/my'),
    enabled: !!user
  });

  const { data: perfSummary } = useQuery({
    queryKey: ['officer-performance', user?.id],
    queryFn: () => apiFetch<OfficerPerformanceSummary>('/analytics/officer-performance'),
    enabled: !!user
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['officer-notifications', user?.id],
    queryFn: () => apiFetch<NotificationItem[]>('/notifications'),
    enabled: !!user
  });

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ['officer-queue'] });
    qc.invalidateQueries({ queryKey: ['officer-performance'] });
    qc.invalidateQueries({ queryKey: ['officer-notifications'] });
  };

  const decisionMutation = useMutation({
    mutationFn: ({ id, accepted, reason }: { id: number; accepted: boolean; reason?: string }) =>
      apiFetch(`/complaints/${id}/officer-decision`, {
        method: 'POST',
        body: JSON.stringify({ accepted, reason })
      }),
    onSuccess: () => {
      setDeclineTarget(null);
      setDeclineReason('');
      refreshAll();
    }
  });

  const progressMutation = useMutation({
    mutationFn: ({ id, stage, remarks }: { id: number; stage: string; remarks: string }) =>
      apiFetch(`/complaints/${id}/officer-progress`, {
        method: 'POST',
        body: JSON.stringify({ stage, remarks })
      }),
    onSuccess: refreshAll
  });

  const resolveMutation = useMutation({
    mutationFn: async () => {
      if (!completeTarget) return;
      if (beforePhoto) await uploadComplaintImage(completeTarget.id, beforePhoto, 'before');
      if (afterPhoto) await uploadComplaintImage(completeTarget.id, afterPhoto, 'after');
      return apiFetch(`/complaints/${completeTarget.id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({
          contractor: contractor || 'Municipal Field Crew',
          supervisor: supervisor || user?.name || 'Field Supervisor',
          materials: materials || 'Standard repair kit',
          note
        })
      });
    },
    onSuccess: () => {
      setCompleteTarget(null);
      setContractor('');
      setMaterials('');
      setNote('');
      setBeforePhoto(null);
      setAfterPhoto(null);
      refreshAll();
    }
  });

  const inspectionReportMutation = useMutation({
    mutationFn: async () => {
      const created = await apiFetch<ComplaintView>('/complaints/officer-report', {
        method: 'POST',
        body: JSON.stringify({
          title: repTitle,
          description: repDesc,
          category: repCat,
          address: repAddress,
          area: repArea,
          lat: repLat,
          lng: repLng
        })
      });
      if (repPhoto) {
        await uploadComplaintImage(created.id, repPhoto, 'report');
      }
      return created;
    },
    onSuccess: (created) => {
      setRepSuccess(`Inspection report ${created.code} sent to Municipal Officer for review.`);
      setRepTitle('');
      setRepDesc('');
      setRepAddress('');
      setRepPhoto(null);
      refreshAll();
    }
  });

  const now = Date.now();
  const newAssignments = queue.filter((c) => c.status === 'ASSIGNED' && c.officerAccepted === null);
  const acceptedTasks = queue.filter((c) => c.officerAccepted === true && c.status !== 'CLOSED');
  const inProgressTasks = queue.filter((c) => c.status === 'IN_PROGRESS' || c.status === 'REOPENED');
  const completedTasks = queue.filter((c) => c.status === 'CLOSED' || c.status === 'AWAITING_VERIFICATION');
  const overdueTasks = queue.filter(
    (c) => c.deadline && new Date(c.deadline).getTime() < now && c.status !== 'CLOSED' && c.status !== 'AWAITING_VERIFICATION'
  );
  const todaysTasks = queue.filter((c) => c.status !== 'CLOSED');

  const totalCount = queue.length;
  const solvedPct = totalCount === 0 ? 0 : Math.round((completedTasks.length * 1000) / totalCount) / 10;
  const pendingPct = totalCount === 0 ? 0 : Math.round(((totalCount - completedTasks.length) * 1000) / totalCount) / 10;

  const myPerf = perfSummary?.officers.find((o) => o.officerId === user?.id);

  const filteredQueue = queue.filter((c) => {
    if (filterMode === 'new') return c.status === 'ASSIGNED' && c.officerAccepted === null;
    if (filterMode === 'active') return c.status === 'ASSIGNED' || c.status === 'IN_PROGRESS' || c.status === 'REOPENED';
    if (filterMode === 'completed') return c.status === 'CLOSED' || c.status === 'AWAITING_VERIFICATION';
    if (filterMode === 'overdue') return overdueTasks.some((o) => o.id === c.id);
    return true;
  });

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#172B4D] pb-20 md:pb-8">
      {/* Rugged Mobile-First Field Officer Header */}
      <header className="bg-[#0B2545] text-white sticky top-0 z-40 shadow-md border-b-4 border-[#F2A900]">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CivicConnectLogo variant="light" showTagline={false} layout="inline" />
            <span className="px-2.5 py-0.5 rounded-full bg-[#F2A900] text-[#0B2545] text-[10px] font-extrabold uppercase">
              Field Officer
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setTab('notifications')}
              className="relative p-2.5 rounded-xl bg-white/10 hover:bg-white/20"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {notifications.filter((n) => !n.read).length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#E5484D] text-[10px] font-bold flex items-center justify-center">
                  {notifications.filter((n) => !n.read).length}
                </span>
              )}
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-[#E5484D]/80 text-xs font-bold min-h-[40px]"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Desktop Tab Bar */}
        <div className="hidden md:block bg-[#081b33] border-t border-white/10">
          <div className="max-w-5xl mx-auto px-4 flex gap-1 py-1.5 overflow-x-auto">
            {[
              { key: 'dashboard', label: 'My Dashboard', icon: LayoutDashboard },
              { key: 'assignments', label: `My Assignments (${queue.length})`, icon: ClipboardList },
              { key: 'map', label: 'Map & Navigation', icon: MapIcon },
              { key: 'report', label: 'Report Problem', icon: PlusCircle },
              { key: 'performance', label: 'My Performance', icon: BarChart3 }
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key as OfficerTab)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                  tab === t.key ? 'bg-[#F2A900] text-[#0B2545]' : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                <t.icon className="w-4 h-4" /> {t.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* 1. MY DASHBOARD */}
        {tab === 'dashboard' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase text-[#B47B00]">Field Operations • {user?.ward || 'Ward 42'}</p>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B2545] mt-0.5">{user?.name}</h1>
                <p className="text-xs text-slate-500 mt-1">
                  Solved: <strong className="text-[#16A36A]">{solvedPct}%</strong> • Pending: <strong className="text-[#B47B00]">{pendingPct}%</strong>
                </p>
              </div>
              <button
                onClick={() => setTab('assignments')}
                className="px-5 py-3.5 rounded-xl bg-[#0B2545] text-white font-bold text-sm min-h-[46px]"
              >
                Open Work Queue ({queue.length}) →
              </button>
            </div>

            {/* Solved vs Pending % Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-[#16A36A]">Solved Cases: {solvedPct}% ({completedTasks.length}/{totalCount})</span>
                <span className="text-[#B47B00]">Pending Cases: {pendingPct}% ({totalCount - completedTasks.length}/{totalCount})</span>
              </div>
              <div className="w-full h-3 rounded-full bg-amber-100 overflow-hidden">
                <div className="h-full bg-[#16A36A]" style={{ width: `${solvedPct}%` }} />
              </div>
            </div>

            {/* 6 Field Dashboard Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              {[
                { label: 'New Assignments', val: newAssignments.length, color: 'border-l-4 border-[#1769D2]', filter: 'new' },
                { label: "Today's Tasks", val: todaysTasks.length, color: 'border-l-4 border-[#0B2545]', filter: 'active' },
                { label: 'Accepted Tasks', val: acceptedTasks.length, color: 'border-l-4 border-[#16A36A]', filter: 'active' },
                { label: 'In Progress', val: inProgressTasks.length, color: 'border-l-4 border-[#F2A900]', filter: 'active' },
                { label: 'Completed Tasks', val: completedTasks.length, color: 'border-l-4 border-[#16A36A]', filter: 'completed' },
                { label: 'Overdue Tasks', val: overdueTasks.length, color: 'border-l-4 border-[#E5484D]', filter: 'overdue' }
              ].map((card) => (
                <button
                  key={card.label}
                  onClick={() => {
                    setFilterMode(card.filter as typeof filterMode);
                    setTab('assignments');
                  }}
                  className={`bg-white rounded-2xl border border-slate-200 p-4 text-left shadow-xs hover:shadow-md transition-all ${card.color}`}
                >
                  <p className="text-xs font-semibold text-slate-500">{card.label}</p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-[#0B2545] mt-1">{card.val}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 2. MY ASSIGNMENTS */}
        {tab === 'assignments' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(['all', 'new', 'active', 'completed', 'overdue'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setFilterMode(m)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold capitalize min-h-[40px] ${
                    filterMode === m ? 'bg-[#0B2545] text-white' : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {filteredQueue.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                No tasks in this filter.
              </div>
            ) : (
              filteredQueue.map((c) => {
                const thumb = resolveFileUrl(c.images.find((i) => i.type === 'before' || i.type === 'report')?.url);
                const isOverdue = c.deadline && new Date(c.deadline).getTime() < now && c.status !== 'CLOSED' && c.status !== 'AWAITING_VERIFICATION';
                return (
                  <div key={c.id} className="bg-white rounded-2xl border-2 border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-extrabold text-xs px-2.5 py-1 rounded-lg bg-[#0B2545] text-white">
                          {c.code}
                        </span>
                        <PriorityBadge priority={c.priority} />
                        {isOverdue && (
                          <span className="px-2 py-0.5 rounded bg-red-100 text-[#E5484D] text-[10px] font-bold">
                            OVERDUE
                          </span>
                        )}
                      </div>
                      <StatusBadge status={c.status} />
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4">
                      {thumb && (
                        <img src={thumb} alt={c.title} className="w-full sm:w-36 h-32 object-cover rounded-xl border border-slate-200 shrink-0" />
                      )}
                      <div className="space-y-1.5 flex-1">
                        <h2 className="text-base sm:text-lg font-extrabold text-[#0B2545]">{c.title}</h2>
                        <p className="text-xs text-slate-600">{c.description}</p>
                        <p className="text-xs text-slate-500">
                          <strong>Category:</strong> {c.category} • <strong>Location:</strong> {c.address} ({c.area})
                        </p>
                        {c.deadline && (
                          <p className="text-xs text-slate-500 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#F2A900]" />
                            Deadline: <strong>{new Date(c.deadline).toLocaleString()}</strong>
                          </p>
                        )}
                        {c.instructions && (
                          <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-[#0B2545]">
                            <strong>Municipal Instructions:</strong> {c.instructions}
                          </div>
                        )}
                        {c.status === 'REOPENED' && c.rejectionReason && (
                          <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-[#E5484D]">
                            <strong>Returned for Correction:</strong> {c.rejectionReason}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Large Rugged Field Controls */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 py-3 rounded-xl bg-[#0B2545] text-white font-bold text-xs min-h-[46px]"
                      >
                        <Navigation className="w-4 h-4 text-[#F2A900]" /> Navigate
                      </a>
                      <a
                        href={`tel:${c.citizenPhone || '+919876543210'}`}
                        className="inline-flex items-center justify-center gap-1.5 py-3 rounded-xl bg-slate-100 text-[#0B2545] font-bold text-xs border border-slate-300 min-h-[46px]"
                      >
                        <Phone className="w-4 h-4 text-[#1769D2]" /> Call Citizen
                      </a>

                      {c.status === 'ASSIGNED' && c.officerAccepted === null && (
                        <>
                          <button
                            onClick={() => decisionMutation.mutate({ id: c.id, accepted: true })}
                            className="inline-flex items-center justify-center gap-1.5 py-3 rounded-xl bg-[#16A36A] text-white font-bold text-xs min-h-[46px]"
                          >
                            <CheckCircle2 className="w-4 h-4" /> Accept Task
                          </button>
                          <button
                            onClick={() => setDeclineTarget(c)}
                            className="inline-flex items-center justify-center gap-1.5 py-3 rounded-xl bg-[#E5484D] text-white font-bold text-xs min-h-[46px]"
                          >
                            <XCircle className="w-4 h-4" /> Reject
                          </button>
                        </>
                      )}

                      {(c.status === 'ASSIGNED' || c.status === 'IN_PROGRESS' || c.status === 'REOPENED') &&
                        c.officerAccepted !== null && (
                          <>
                            <button
                              onClick={() =>
                                progressMutation.mutate({
                                  id: c.id,
                                  stage: 'ON_THE_WAY',
                                  remarks: progressRemarks[c.id] || 'Crew en route to location.'
                                })
                              }
                              className="inline-flex items-center justify-center gap-1.5 py-3 rounded-xl bg-[#1769D2] text-white font-bold text-xs min-h-[46px]"
                            >
                              <Truck className="w-4 h-4" /> On the Way
                            </button>
                            <button
                              onClick={() =>
                                progressMutation.mutate({
                                  id: c.id,
                                  stage: 'WORK_STARTED',
                                  remarks: progressRemarks[c.id] || 'Repair work started on site.'
                                })
                              }
                              className="inline-flex items-center justify-center gap-1.5 py-3 rounded-xl bg-[#F2A900] text-[#0B2545] font-extrabold text-xs min-h-[46px]"
                            >
                              <Play className="w-4 h-4" /> Work Started
                            </button>
                          </>
                        )}
                    </div>

                    {(c.status === 'ASSIGNED' || c.status === 'IN_PROGRESS' || c.status === 'REOPENED') &&
                      c.officerAccepted !== null && (
                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          <input
                            value={progressRemarks[c.id] || ''}
                            onChange={(e) => setProgressRemarks({ ...progressRemarks, [c.id]: e.target.value })}
                            placeholder="Add progress remarks..."
                            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
                          />
                          <button
                            onClick={() => setCompleteTarget(c)}
                            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#16A36A] text-white font-extrabold text-xs min-h-[46px]"
                          >
                            <Camera className="w-4 h-4" /> Upload Before/After &amp; Complete
                          </button>
                        </div>
                      )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* 3. MAP & NAVIGATION */}
        {tab === 'map' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden h-[440px]">
              <MapContainer center={[12.9716, 77.638]} zoom={12} className="h-full w-full z-0">
                <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                {queue.map((c) => (
                  <Marker key={c.id} position={[c.lat || 12.9716, c.lng || 77.638]}>
                    <Popup>
                      <div className="text-xs space-y-1.5">
                        <p className="font-bold">{c.code}: {c.title}</p>
                        <p>{c.address} ({c.area})</p>
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-block px-2.5 py-1 rounded bg-[#0B2545] text-white font-bold"
                        >
                          Open Google Maps Nav
                        </a>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {todaysTasks.slice(0, 4).map((c) => (
                <div key={c.id} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-[#0B2545] truncate">{c.code} • {c.title}</p>
                    <p className="text-[11px] text-slate-500 truncate"><MapPin className="w-3 h-3 inline" /> {c.address}</p>
                  </div>
                  <button
                    onClick={() => progressMutation.mutate({ id: c.id, stage: 'ARRIVED', remarks: 'Arrived on site.' })}
                    className="shrink-0 px-3 py-2 rounded-lg bg-[#1769D2] text-white text-xs font-bold"
                  >
                    Mark Arrived
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. REPORT NEW FIELD PROBLEM */}
        {tab === 'report' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              inspectionReportMutation.mutate();
            }}
            className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-xs"
          >
            <div>
              <h2 className="text-lg font-extrabold text-[#0B2545]">Report Field Inspection Problem</h2>
              <p className="text-xs text-slate-500">Submitted directly to the Municipal Officer for official approval.</p>
            </div>

            {repSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-[#16A36A]/30 text-xs font-bold text-[#16A36A]">
                {repSuccess}
              </div>
            )}

            <input
              required
              value={repTitle}
              onChange={(e) => setRepTitle(e.target.value)}
              placeholder="Issue Title (e.g., Damaged manhole cover near Market)"
              className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
            />

            <div className="grid sm:grid-cols-2 gap-3">
              <select value={repCat} onChange={(e) => setRepCat(e.target.value)} className="px-3.5 py-3 rounded-xl border border-slate-300 text-sm bg-white">
                {CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
              </select>
              <input
                required
                value={repArea}
                onChange={(e) => setRepArea(e.target.value)}
                placeholder="Ward"
                className="px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <textarea
              required
              rows={3}
              value={repDesc}
              onChange={(e) => setRepDesc(e.target.value)}
              placeholder="Detailed inspection notes..."
              className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
            />

            <div className="flex gap-2">
              <input
                required
                value={repAddress}
                onChange={(e) => setRepAddress(e.target.value)}
                placeholder="Exact street address / landmark"
                className="flex-1 px-3.5 py-3 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="button"
                onClick={() =>
                  navigator.geolocation?.getCurrentPosition((pos) => {
                    setRepLat(Number(pos.coords.latitude.toFixed(6)));
                    setRepLng(Number(pos.coords.longitude.toFixed(6)));
                  })
                }
                className="px-4 py-3 rounded-xl bg-slate-100 border border-slate-300 text-xs font-bold"
              >
                GPS
              </button>
            </div>

            <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-slate-300 cursor-pointer text-sm text-slate-600">
              <Camera className="w-4 h-4 text-[#1769D2]" />
              <span>{repPhoto ? repPhoto.name : 'Attach Inspection Photo'}</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => setRepPhoto(e.target.files?.[0] || null)} />
            </label>

            <button
              type="submit"
              disabled={inspectionReportMutation.isPending}
              className="w-full py-3.5 rounded-xl bg-[#0B2545] text-white font-bold text-sm min-h-[48px]"
            >
              {inspectionReportMutation.isPending ? 'Sending...' : 'Send to Municipal Officer for Review'}
            </button>
          </form>
        )}

        {/* 5. MY PERFORMANCE */}
        {tab === 'performance' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs text-slate-500 font-semibold">Total Assigned</p>
                <p className="text-3xl font-extrabold text-[#0B2545] mt-1">{myPerf?.totalAssigned ?? totalCount}</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs text-slate-500 font-semibold">Completed Tasks</p>
                <p className="text-3xl font-extrabold text-[#16A36A] mt-1">{myPerf?.completed ?? completedTasks.length}</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs text-slate-500 font-semibold">Pending Tasks</p>
                <p className="text-3xl font-extrabold text-[#F2A900] mt-1">{myPerf?.pending ?? (totalCount - completedTasks.length)}</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs text-slate-500 font-semibold">Delayed / Overdue</p>
                <p className="text-3xl font-extrabold text-[#E5484D] mt-1">{myPerf?.overdue ?? overdueTasks.length}</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs text-slate-500 font-semibold">Solved %</p>
                <p className="text-3xl font-extrabold text-[#16A36A] mt-1">{myPerf?.solvedPercent ?? solvedPct}%</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs text-slate-500 font-semibold">Avg Completion Time</p>
                <p className="text-3xl font-extrabold text-[#1769D2] mt-1">{myPerf?.avgHours ?? 18.5}h</p>
              </div>
            </div>
          </div>
        )}

        {/* 6. NOTIFICATIONS */}
        {tab === 'notifications' && (
          <div className="space-y-3">
            <h2 className="font-bold text-lg text-[#0B2545]">Field Officer Alerts</h2>
            {notifications.map((n) => (
              <div key={n.id} className="bg-white rounded-xl border border-slate-200 p-4 text-xs">
                <span className="font-bold text-[#1769D2]">{n.type}</span>
                <p className="text-sm font-medium text-[#0B2545] mt-0.5">{n.message}</p>
                <span className="text-[10px] text-slate-400">{new Date(n.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-[#0B2545] text-white border-t border-white/10 grid grid-cols-5 z-40">
        {[
          { key: 'dashboard', label: 'Home', icon: LayoutDashboard },
          { key: 'assignments', label: 'Tasks', icon: ClipboardList },
          { key: 'map', label: 'Map', icon: MapIcon },
          { key: 'report', label: 'Report', icon: PlusCircle },
          { key: 'performance', label: 'Stats', icon: BarChart3 }
        ].map((item) => (
          <button
            key={item.key}
            onClick={() => setTab(item.key as OfficerTab)}
            className={`py-2.5 flex flex-col items-center gap-0.5 text-[10px] font-bold ${
              tab === item.key ? 'text-[#F2A900]' : 'text-slate-300'
            }`}
          >
            <item.icon className="w-5 h-5" />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Decline Assignment Modal */}
      {declineTarget && (
        <div className="fixed inset-0 z-50 bg-[#0B2545]/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-[#0B2545]">Reject Assignment ({declineTarget.code})</h3>
              <button onClick={() => setDeclineTarget(null)}><X className="w-5 h-5" /></button>
            </div>
            <textarea
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Reason for declining (e.g., wrong jurisdiction, equipment unavailable)..."
              rows={3}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <button
              onClick={() => decisionMutation.mutate({ id: declineTarget.id, accepted: false, reason: declineReason })}
              disabled={!declineReason.trim()}
              className="w-full py-3 rounded-xl bg-[#E5484D] text-white font-bold text-sm disabled:opacity-50"
            >
              Confirm Decline &amp; Notify Municipal HQ
            </button>
          </div>
        </div>
      )}

      {/* Work Completion Modal (Before + After Photos & Remarks) */}
      {completeTarget && (
        <div className="fixed inset-0 z-50 bg-[#0B2545]/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-[#0B2545]">Submit Work Completion ({completeTarget.code})</h3>
              <button onClick={() => setCompleteTarget(null)}><X className="w-5 h-5" /></button>
            </div>
            <input
              value={contractor}
              onChange={(e) => setContractor(e.target.value)}
              placeholder="Contractor / Crew Name"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              value={supervisor}
              onChange={(e) => setSupervisor(e.target.value)}
              placeholder="Supervisor Name"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              value={materials}
              onChange={(e) => setMaterials(e.target.value)}
              placeholder="Materials Used"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Completion remarks..."
              rows={2}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-dashed border-slate-300 cursor-pointer text-xs text-slate-600">
                <Camera className="w-4 h-4" />
                <span>{beforePhoto ? 'Before Ready' : 'Before Photo'}</span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => setBeforePhoto(e.target.files?.[0] || null)} />
              </label>
              <label className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-dashed border-emerald-400 cursor-pointer text-xs text-[#16A36A] font-semibold">
                <Camera className="w-4 h-4" />
                <span>{afterPhoto ? 'After Ready' : 'After Photo *'}</span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => setAfterPhoto(e.target.files?.[0] || null)} />
              </label>
            </div>
            <button
              onClick={() => resolveMutation.mutate()}
              disabled={resolveMutation.isPending}
              className="w-full py-3 rounded-xl bg-[#16A36A] text-white font-bold text-sm min-h-[46px]"
            >
              {resolveMutation.isPending ? 'Submitting...' : 'Submit Work for Verification'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
