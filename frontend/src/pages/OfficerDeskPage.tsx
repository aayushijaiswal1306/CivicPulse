import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Navigation, Phone, Play, Camera, CheckSquare, Wrench, X, MapPin } from 'lucide-react';
import { apiFetch, uploadComplaintImage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { ComplaintView } from '../types';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import { CardSkeleton } from '../components/Skeleton';

export function OfficerDeskPage() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const [selected, setSelected] = useState<ComplaintView | null>(null);
  const [contractor, setContractor] = useState('');
  const [supervisor, setSupervisor] = useState('');
  const [materials, setMaterials] = useState('');
  const [note, setNote] = useState('');
  const [afterPhoto, setAfterPhoto] = useState<File | null>(null);
  const [tab, setTab] = useState<'active' | 'awaiting' | 'completed'>('active');

  const { data: queue = [], isLoading } = useQuery({
    queryKey: ['officer-queue', user?.id],
    queryFn: () => apiFetch<ComplaintView[]>('/complaints/officer/my'),
    enabled: !!user
  });

  const mobilizeMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/complaints/${id}/mobilize`, { method: 'POST', body: '{}' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['officer-queue'] })
  });

  const resolveMutation = useMutation({
    mutationFn: async () => {
      if (!selected) return;
      if (afterPhoto) {
        await uploadComplaintImage(selected.id, afterPhoto, 'after');
      }
      return apiFetch(`/complaints/${selected.id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ contractor, supervisor, materials, note })
      });
    },
    onSuccess: () => {
      setSelected(null);
      setContractor('');
      setSupervisor('');
      setMaterials('');
      setNote('');
      setAfterPhoto(null);
      qc.invalidateQueries({ queryKey: ['officer-queue'] });
    }
  });

  const filtered = queue.filter((c) => {
    if (tab === 'active') return c.status === 'ASSIGNED' || c.status === 'IN_PROGRESS' || c.status === 'REOPENED';
    if (tab === 'awaiting') return c.status === 'AWAITING_VERIFICATION';
    return c.status === 'CLOSED';
  });

  return (
    <div className="space-y-6">
      <div className="bg-[#0B2545] text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
            <Wrench className="w-4 h-4" /> Field Engineer Work-Order Desk
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold mt-1">{user?.name}</h1>
          <p className="text-xs text-slate-300">Assigned Jurisdiction: {user?.ward || 'Ward 42'}</p>
        </div>
        <div className="flex gap-1.5 bg-white/10 p-1 rounded-xl">
          {(['active', 'awaiting', 'completed'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold capitalize min-h-[40px] transition-colors ${
                tab === t ? 'bg-[#1769D2] text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <CardSkeleton count={2} />
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No work orders in this queue.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-xs bg-blue-50 text-[#1769D2] px-2.5 py-1 rounded-lg">
                    {c.code}
                  </span>
                  <PriorityBadge priority={c.priority} />
                </div>
                <StatusBadge status={c.status} />
              </div>

              <div>
                <Link to={`/complaints/${c.id}`} className="text-lg font-bold text-[#172B4D] hover:text-[#1769D2]">
                  {c.title}
                </Link>
                <p className="text-sm text-slate-600 mt-1">{c.description}</p>
                <p className="text-xs text-slate-500 mt-2 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#1769D2]" />
                  <span>{c.address} ({c.area}) • Dept: <strong>{c.department}</strong></span>
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#0B2545] text-white font-bold text-xs min-h-[44px]"
                >
                  <Navigation className="w-4 h-4 text-emerald-400" /> GPS Nav
                </a>

                <a
                  href={`tel:${c.citizenPhone || '+919876543210'}`}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-100 text-[#172B4D] font-bold text-xs border border-slate-200 min-h-[44px]"
                >
                  <Phone className="w-4 h-4 text-[#1769D2]" /> Call Reporter
                </a>

                {(c.status === 'ASSIGNED' || c.status === 'REOPENED') && (
                  <button
                    onClick={() => mobilizeMutation.mutate(c.id)}
                    disabled={mobilizeMutation.isPending}
                    className="col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1769D2] hover:bg-[#1458b3] text-white font-bold text-xs min-h-[44px]"
                  >
                    <Play className="w-4 h-4" /> Mobilize Crew (In Progress)
                  </button>
                )}

                {c.status === 'IN_PROGRESS' && (
                  <button
                    onClick={() => setSelected(c)}
                    className="col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#16A36A] hover:bg-[#128a59] text-white font-bold text-xs min-h-[44px]"
                  >
                    <CheckSquare className="w-4 h-4" /> Upload After Photo &amp; Resolve
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* After-Repair Evidence Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-[#0B2545]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-[#172B4D]">After-Repair Evidence ({selected.code})</h3>
              <button onClick={() => setSelected(null)} className="p-1 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              required
              value={contractor}
              onChange={(e) => setContractor(e.target.value)}
              placeholder="Contractor Name"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              required
              value={supervisor}
              onChange={(e) => setSupervisor(e.target.value)}
              placeholder="Crew Supervisor Name"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              required
              value={materials}
              onChange={(e) => setMaterials(e.target.value)}
              placeholder="Materials Used (e.g., Cold-mix bitumen 40kg)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Work summary notes..."
              rows={2}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-slate-300 cursor-pointer text-sm text-slate-600 hover:bg-slate-50">
              <Camera className="w-4 h-4 text-[#1769D2]" />
              <span>{afterPhoto ? afterPhoto.name : 'Upload After-Repair Photo'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setAfterPhoto(e.target.files?.[0] || null)}
              />
            </label>
            <button
              onClick={() => resolveMutation.mutate()}
              disabled={!contractor || !supervisor || !materials || resolveMutation.isPending}
              className="w-full py-3 rounded-xl bg-[#16A36A] hover:bg-[#128a59] text-white font-bold text-sm min-h-[44px] disabled:opacity-50"
            >
              {resolveMutation.isPending ? 'Submitting...' : 'Mark Resolved & Notify Citizen'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
