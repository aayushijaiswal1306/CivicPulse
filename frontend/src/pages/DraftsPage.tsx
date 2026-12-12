import { useEffect, useState } from 'react';
import { WifiOff, RefreshCw, CheckCircle2 } from 'lucide-react';
import { db } from '../db/dexie';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { OfflineDraft } from '../types';

export function DraftsPage() {
  const { user } = useAuth();
  const [drafts, setDrafts] = useState<OfflineDraft[]>([]);
  const [syncing, setSyncing] = useState(false);

  const loadDrafts = async () => {
    const all = await db.drafts.orderBy('createdAt').reverse().toArray();
    setDrafts(all);
  };

  useEffect(() => {
    loadDrafts();
    const onOnline = () => {
      if (user) syncAll();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [user]);

  const syncAll = async () => {
    if (!user || !navigator.onLine) return;
    setSyncing(true);
    try {
      const pending = await db.drafts.where('syncStatus').equals('PENDING').toArray();
      for (const d of pending) {
        await apiFetch('/complaints', {
          method: 'POST',
          body: JSON.stringify({
            title: d.title,
            description: d.description,
            category: d.category,
            lat: d.lat,
            lng: d.lng,
            address: d.address,
            area: d.area,
            localUuid: d.localUuid
          })
        });
        await apiFetch('/drafts/sync', {
          method: 'POST',
          body: JSON.stringify({ localUuid: d.localUuid, payload: JSON.stringify(d) })
        });
        if (d.id) {
          await db.drafts.update(d.id, { syncStatus: 'SYNCED' });
        }
      }
      await loadDrafts();
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <WifiOff className="w-6 h-6 text-amber-600" /> Offline Drafts
          </h1>
          <p className="text-sm text-slate-600">Stored locally in IndexedDB. Auto-syncs on reconnect.</p>
        </div>
        <button
          onClick={syncAll}
          disabled={syncing || !user}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#13845B] text-white font-semibold text-sm min-h-[44px] disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Syncing...' : 'Sync Pending Drafts'}
        </button>
      </div>

      {drafts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No offline drafts saved.
        </div>
      ) : (
        <div className="space-y-3">
          {drafts.map((d) => (
            <div key={d.localUuid} className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-slate-900">{d.title}</h3>
                <p className="text-xs text-slate-500">{d.area} • {d.category}</p>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                  d.syncStatus === 'SYNCED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {d.syncStatus === 'SYNCED' && <CheckCircle2 className="w-3.5 h-3.5" />}
                {d.syncStatus === 'SYNCED' ? 'Synced' : 'Pending Sync'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
