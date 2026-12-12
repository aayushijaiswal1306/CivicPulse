import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { apiFetch } from '../api/client';
import type { ComplaintView } from '../types';
import { StatusBadge } from '../components/StatusBadge';

export function TrackPage() {
  const [code, setCode] = useState('');
  const [result, setResult] = useState<ComplaintView | null>(null);
  const [error, setError] = useState('');

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);
    try {
      const data = await apiFetch<ComplaintView>(`/complaints/code/${code.trim().toUpperCase()}`);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Complaint not found');
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-10 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Track Complaint</h1>
        <p className="text-sm text-slate-600 mt-1">Enter your unique CP-#### code to check live status.</p>
      </div>

      <form onSubmit={handleTrack} className="flex gap-2">
        <input
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="e.g., CP-1040"
          className="flex-1 px-4 py-3 rounded-xl border border-slate-300 text-sm font-mono uppercase"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-[#13845B] text-white font-semibold text-sm min-h-[44px]"
        >
          <Search className="w-4 h-4" /> Track
        </button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {result && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono font-bold text-[#13845B]">{result.code}</span>
            <StatusBadge status={result.status} />
          </div>
          <h2 className="font-bold text-lg text-slate-900">{result.title}</h2>
          <p className="text-sm text-slate-600">{result.address} ({result.area})</p>
          <Link to={`/complaints/${result.id}`} className="inline-block text-sm font-semibold text-[#13845B] hover:underline">
            View Full Timeline & Evidence →
          </Link>
        </div>
      )}
    </div>
  );
}
