import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ThumbsUp, MapPin, Search, Flame } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { ComplaintView } from '../types';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';

export function ExplorePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'newest' | 'votes'>('votes');

  const { data: complaints = [], isLoading } = useQuery({
    queryKey: ['complaints-all'],
    queryFn: () => apiFetch<ComplaintView[]>('/complaints')
  });

  const voteMutation = useMutation({
    mutationFn: (id: number) => apiFetch<ComplaintView>(`/complaints/${id}/vote`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['complaints-all'] })
  });

  const filtered = complaints
    .filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.title.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q) ||
          c.area.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) =>
      sortBy === 'votes'
        ? b.voteCount - a.voteCount
        : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Explore & Support Community Issues</h1>
          <p className="text-sm text-slate-600">Upvote urgent problems to boost their municipal priority.</p>
        </div>
        <Link
          to="/report"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#13845B] text-white font-semibold text-sm min-h-[44px]"
        >
          + Report Problem
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 grid sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search CP-####, ward, title..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="ALL">All Statuses</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="ASSIGNED">Assigned</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="AWAITING_VERIFICATION">Awaiting Verification</option>
          <option value="CLOSED">Closed</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'newest' | 'votes')}
          className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="votes">Sort: Top Voted (Priority)</option>
          <option value="newest">Sort: Newest First</option>
        </select>
      </div>

      {/* Map */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="h-64 sm:h-72 w-full">
          <MapContainer center={[12.9716, 77.5946]} zoom={12} className="h-full w-full z-0">
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {filtered.map((c) => (
              <Marker key={c.id} position={[c.lat || 12.9716, c.lng || 77.5946]}>
                <Popup>
                  <div className="text-xs">
                    <p className="font-bold">{c.code}: {c.title}</p>
                    <p>{c.area} • {c.status}</p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>

      {/* Cards */}
      {isLoading ? (
        <p className="text-sm text-slate-500">Loading complaints...</p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c, idx) => (
            <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between shadow-sm">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-[#13845B]">{c.code}</span>
                    {idx === 0 && sortBy === 'votes' && c.voteCount > 0 && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                        <Flame className="w-3 h-3" /> Top Voted
                      </span>
                    )}
                  </div>
                  <StatusBadge status={c.status} />
                </div>
                <Link to={`/complaints/${c.id}`} className="font-bold text-slate-900 hover:text-[#13845B] line-clamp-2">
                  {c.title}
                </Link>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">{c.description}</p>
                <p className="text-xs text-slate-500 mt-2 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 shrink-0" /> {c.area} • {c.category}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <PriorityBadge priority={c.priority} />
                <button
                  onClick={() => {
                    if (!user) return navigate('/login');
                    voteMutation.mutate(c.id);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold min-h-[38px] transition-colors ${
                    c.votedByMe
                      ? 'bg-[#13845B] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-[#13845B]'
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  {c.voteCount} Support
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
