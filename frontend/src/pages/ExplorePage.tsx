import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ThumbsUp, MapPin, Search, Flame, Building2, UserCheck, Calendar } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { ComplaintView } from '../types';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import { CardSkeleton } from '../components/Skeleton';

const PAGE_SIZE = 6;

export function ExplorePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') || '');

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setSearch(q);
  }, [searchParams]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'newest' | 'votes'>('votes');
  const [page, setPage] = useState(1);

  const { data: complaints = [], isLoading } = useQuery({
    queryKey: ['complaints-all'],
    queryFn: () => apiFetch<ComplaintView[]>('/complaints')
  });

  const voteMutation = useMutation({
    mutationFn: (id: number) => apiFetch<ComplaintView>(`/complaints/${id}/vote`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['complaints-all'] })
  });

  const categories = Array.from(new Set(complaints.map((c) => c.category)));

  const filtered = complaints
    .filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.title.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q) ||
          c.area.toLowerCase().includes(q) ||
          c.address.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      const aDone = a.status === 'CLOSED' || a.status === 'AWAITING_VERIFICATION' ? 1 : 0;
      const bDone = b.status === 'CLOSED' || b.status === 'AWAITING_VERIFICATION' ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone; // Keep verified & completed cards at bottom
      return sortBy === 'votes'
        ? b.voteCount - a.voteCount
        : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172B4D]">Community Feed</h1>
          <p className="text-sm text-slate-500">Search, filter, and upvote neighborhood issues to prioritize resolution.</p>
        </div>
        <Link
          to="/map"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B2545] text-white font-semibold text-xs min-h-[42px]"
        >
          <MapPin className="w-4 h-4" /> Open Map View
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search CP-####, ward, title..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="ALL">All Statuses</option>
          <option value="SUBMITTED">Pending (Reported)</option>
          <option value="ASSIGNED">Assigned</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="AWAITING_VERIFICATION">Resolved (Awaiting Verify)</option>
          <option value="REOPENED">Reopened</option>
          <option value="CLOSED">Citizen Verified</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="ALL">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'newest' | 'votes')}
          className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="votes">Sort: Top Supported</option>
          <option value="newest">Sort: Newest First</option>
        </select>
      </div>

      {/* Cards */}
      {isLoading ? (
        <CardSkeleton count={6} />
      ) : paged.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No complaints match your current filters.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {paged.map((c, idx) => {
            const thumb = c.images[0]?.url;
            return (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition-all"
              >
                {thumb && (
                  <Link to={`/complaints/${c.id}`} className="block h-40 overflow-hidden bg-slate-100">
                    <img src={thumb} alt={c.title} className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
                  </Link>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-[#1769D2]">{c.code}</span>
                        {idx === 0 && page === 1 && sortBy === 'votes' && c.voteCount > 0 && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-amber-50 text-[#B47B00] px-2 py-0.5 rounded-full">
                            <Flame className="w-3 h-3" /> Top
                          </span>
                        )}
                      </div>
                      <StatusBadge status={c.status} />
                    </div>

                    <Link to={`/complaints/${c.id}`} className="font-bold text-[#172B4D] hover:text-[#1769D2] line-clamp-2">
                      {c.title}
                    </Link>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{c.description}</p>

                    <div className="mt-3 space-y-1 text-[11px] text-slate-500">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#1769D2]" /> {c.area} • {c.category}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" /> {c.department || 'Awaiting Dept'}
                        {c.officerName && (
                          <>
                            <span>•</span>
                            <UserCheck className="w-3.5 h-3.5 text-[#16A36A]" /> {c.officerName.split('(')[0]}
                          </>
                        )}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" /> {new Date(c.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <PriorityBadge priority={c.priority} />
                    <button
                      onClick={() => {
                        if (!user) return navigate('/login');
                        voteMutation.mutate(c.id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold min-h-[38px] transition-colors ${
                        c.votedByMe
                          ? 'bg-[#1769D2] text-white'
                          : 'bg-slate-100 text-[#172B4D] hover:bg-blue-50 hover:text-[#1769D2]'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      {c.voteCount} Support
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          {Array.from({ length: totalPages }).map((_, i) => (
            <button
              key={i}
              onClick={() => setPage(i + 1)}
              className={`w-9 h-9 rounded-xl text-xs font-bold transition-colors ${
                page === i + 1
                  ? 'bg-[#0B2545] text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
