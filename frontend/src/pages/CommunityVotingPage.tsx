import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ThumbsUp, Flame, MapPin, Award } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { ComplaintView } from '../types';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import { CardSkeleton } from '../components/Skeleton';

export function CommunityVotingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [areaFilter, setAreaFilter] = useState('ALL');

  const { data: complaints = [], isLoading } = useQuery({
    queryKey: ['complaints-voting'],
    queryFn: () => apiFetch<ComplaintView[]>('/complaints')
  });

  const voteMutation = useMutation({
    mutationFn: (id: number) => apiFetch<ComplaintView>(`/complaints/${id}/vote`, { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['complaints-voting'] });
      qc.invalidateQueries({ queryKey: ['complaints-all'] });
    }
  });

  const categories = Array.from(new Set(complaints.map((c) => c.category)));
  const areas = Array.from(new Set(complaints.map((c) => c.area)));

  const ranked = [...complaints]
    .filter((c) => (categoryFilter === 'ALL' ? true : c.category === categoryFilter))
    .filter((c) => (areaFilter === 'ALL' ? true : c.area === areaFilter))
    .sort((a, b) => b.voteCount - a.voteCount);

  return (
    <div className="space-y-6">
      <div className="bg-[#0B2545] text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
            <Award className="w-4 h-4" /> Community Priority Voting
          </div>
          <h1 className="text-2xl font-extrabold mt-1">Vote for High-Priority Neighborhood Issues</h1>
          <p className="text-sm text-slate-300 mt-1">
            One vote per citizen per complaint. Top-voted issues automatically escalate in municipal priority.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 grid sm:grid-cols-2 gap-3 shadow-xs">
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="ALL">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
        <select
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="ALL">All Wards / Locations</option>
          {areas.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <CardSkeleton count={4} />
      ) : (
        <div className="space-y-3">
          {ranked.map((c, idx) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl font-extrabold text-sm flex items-center justify-center shrink-0 ${
                    idx < 3 ? 'bg-amber-50 text-[#B47B00] border border-amber-200' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  #{idx + 1}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-[#1769D2]">{c.code}</span>
                    {idx === 0 && c.voteCount > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-[#B47B00] text-[10px] font-bold">
                        <Flame className="w-3 h-3" /> Most Supported
                      </span>
                    )}
                    <PriorityBadge priority={c.priority} />
                    <StatusBadge status={c.status} />
                  </div>
                  <Link to={`/complaints/${c.id}`} className="font-bold text-[#172B4D] hover:text-[#1769D2] text-base">
                    {c.title}
                  </Link>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#1769D2]" /> {c.address} ({c.area}) • {c.category}
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  if (!user) return navigate('/login');
                  voteMutation.mutate(c.id);
                }}
                className={`shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold min-h-[44px] transition-colors ${
                  c.votedByMe
                    ? 'bg-[#1769D2] text-white'
                    : 'bg-[#F5F8FC] border border-slate-200 text-[#172B4D] hover:bg-blue-50 hover:text-[#1769D2]'
                }`}
              >
                <ThumbsUp className="w-4 h-4" />
                <span>{c.voteCount}</span>
                <span className="text-xs">{c.votedByMe ? 'Supported' : 'Support'}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
