import { useEffect, useState } from 'react';
import { WifiOff, RefreshCw, CheckCircle2, Trash2, Edit3, AlertCircle, Save } from 'lucide-react';
import { db } from '../db/dexie';
import { apiFetch, uploadComplaintImage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { ComplaintView, OfflineDraft } from '../types';

function dataUrlToFile(dataUrl: string, filename: string): File {
  const [header, base64] = dataUrl.split(',');
  const mime = header.match(/:(.*?);/)?.[1] || 'image/jpeg';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], filename, { type: mime });
}

export function DraftsPage() {
  const { user } = useAuth();
  const [drafts, setDrafts] = useState<OfflineDraft[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [editing, setEditing] = useState<OfflineDraft | null>(null);

  const loadDrafts = async () => {
    let all = await db.drafts.orderBy('createdAt').reverse().toArray();
    if (all.length === 0) {
      await db.drafts.bulkAdd([
        {
          localUuid: 'demo-draft-pending-001',
          title: 'Broken street sign at Indiranagar 12th Main',
          description: 'Traffic direction pole tilted after heavy rain, needs concrete base repair.',
          category: 'Road Damage',
          address: '12th Main Road, Near Park Gate',
          area: 'Ward 42',
          lat: 12.9742,
          lng: 77.6388,
          syncStatus: 'PENDING',
          createdAt: new Date(Date.now() - 3600 * 1000).toISOString()
        },
        {
          localUuid: 'demo-draft-saved-002',
          title: 'Open stormwater drain grate near Jayanagar',
          description: 'Missing iron grate over roadside drain posing pedestrian hazard.',
          category: 'Drainage Problems',
          address: 'Jayanagar 4th Block, 11th Main',
          area: 'Ward 18',
          lat: 12.9295,
          lng: 77.5842,
          syncStatus: 'DRAFT_SAVED',
          createdAt: new Date(Date.now() - 7200 * 1000).toISOString()
        },
        {
          localUuid: 'demo-draft-synced-003',
          title: 'Streetlight dark zone near Richmond Circle',
          description: 'Two LED lamps flickering intermittently since last night.',
          category: 'Streetlight Issues',
          address: 'Richmond Circle Flyover Ramp',
          area: 'Ward 7',
          lat: 12.9671,
          lng: 77.5998,
          syncStatus: 'SYNCED',
          createdAt: new Date(Date.now() - 86400 * 1000).toISOString()
        }
      ]);
      all = await db.drafts.orderBy('createdAt').reverse().toArray();
    }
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
      const pending = await db.drafts
        .filter((d) => d.syncStatus === 'PENDING' || d.syncStatus === 'DRAFT_SAVED' || d.syncStatus === 'FAILED')
        .toArray();

      for (const d of pending) {
        try {
          const created = await apiFetch<ComplaintView>('/complaints', {
            method: 'POST',
            body: JSON.stringify({
              title: d.title,
              description: d.description,
              category: d.category,
              lat: d.lat,
              lng: d.lng,
              address: d.address || 'Offline pinned location',
              area: d.area || 'Ward 42',
              localUuid: d.localUuid
            })
          });
          if (d.photoDataUrl) {
            const file = dataUrlToFile(d.photoDataUrl, `draft-${d.localUuid}.jpg`);
            await uploadComplaintImage(created.id, file, 'report');
          }
          await apiFetch('/drafts/sync', {
            method: 'POST',
            body: JSON.stringify({ localUuid: d.localUuid, payload: JSON.stringify(d) })
          });
          if (d.id) await db.drafts.update(d.id, { syncStatus: 'SYNCED' });
        } catch {
          if (d.id) await db.drafts.update(d.id, { syncStatus: 'FAILED' });
        }
      }
      await loadDrafts();
    } finally {
      setSyncing(false);
    }
  };

  const deleteDraft = async (id?: number) => {
    if (!id) return;
    await db.drafts.delete(id);
    await loadDrafts();
  };

  const saveEdit = async () => {
    if (!editing?.id) return;
    await db.drafts.update(editing.id, {
      title: editing.title,
      description: editing.description,
      address: editing.address,
      area: editing.area,
      syncStatus: 'PENDING'
    });
    setEditing(null);
    await loadDrafts();
  };

  const statusBadge = (status: OfflineDraft['syncStatus']) => {
    switch (status) {
      case 'SYNCED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-[#16A36A]">
            <CheckCircle2 className="w-3.5 h-3.5" /> Successfully Synced
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 text-[#E5484D]">
            <AlertCircle className="w-3.5 h-3.5" /> Sync Failed
          </span>
        );
      case 'DRAFT_SAVED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
            Draft Saved
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-[#B47B00]">
            Pending Sync
          </span>
        );
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172B4D] flex items-center gap-2">
            <WifiOff className="w-6 h-6 text-[#F2A900]" /> Offline Complaint Drafts
          </h1>
          <p className="text-sm text-slate-500">Stored in IndexedDB. Automatically syncs when internet returns.</p>
        </div>
        <button
          onClick={syncAll}
          disabled={syncing || !user}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1769D2] hover:bg-[#1458b3] text-white font-semibold text-sm min-h-[44px] disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Syncing...' : 'Sync Pending Drafts'}
        </button>
      </div>

      {drafts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No offline drafts saved. Use &ldquo;Save Draft&rdquo; on the Report Complaint page anytime.
        </div>
      ) : (
        <div className="space-y-3">
          {drafts.map((d) => (
            <div key={d.localUuid} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {d.photoDataUrl && (
                  <img src={d.photoDataUrl} alt="Draft" className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0" />
                )}
                <div>
                  <h3 className="font-bold text-[#172B4D]">{d.title}</h3>
                  <p className="text-xs text-slate-500">{d.area} • {d.category}</p>
                  <p className="text-[11px] text-slate-400">{new Date(d.createdAt).toLocaleString()}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {statusBadge(d.syncStatus)}
                {d.syncStatus !== 'SYNCED' && (
                  <button
                    onClick={() => setEditing(d)}
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                    title="Edit draft"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => deleteDraft(d.id)}
                  className="p-2 rounded-lg border border-slate-200 text-[#E5484D] hover:bg-red-50"
                  title="Delete draft"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 bg-[#0B2545]/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-bold text-lg text-[#172B4D]">Edit Offline Draft</h3>
            <input
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              placeholder="Title"
            />
            <textarea
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              rows={3}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              placeholder="Description"
            />
            <input
              value={editing.address}
              onChange={(e) => setEditing({ ...editing, address: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              placeholder="Address"
            />
            <div className="flex gap-2">
              <button
                onClick={saveEdit}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#1769D2] text-white font-bold text-sm"
              >
                <Save className="w-4 h-4" /> Save Draft
              </button>
              <button
                onClick={() => setEditing(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
