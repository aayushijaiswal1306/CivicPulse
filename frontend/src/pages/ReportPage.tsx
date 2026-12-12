import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, MapPin, WifiOff, CheckCircle2, Send } from 'lucide-react';
import { apiFetch, uploadComplaintImage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { db } from '../db/dexie';
import type { ComplaintView } from '../types';

const CATEGORIES = [
  'Roads & Potholes',
  'Solid Waste',
  'Streetlights',
  'Drainage & Water',
  'Parks & Trees',
  'Public Safety'
];

export function ReportPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [address, setAddress] = useState('');
  const [area, setArea] = useState(user?.ward || 'Ward 42');
  const [lat, setLat] = useState<number>(12.9716);
  const [lng, setLng] = useState<number>(77.5946);
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [savedOffline, setSavedOffline] = useState(false);

  const detectGps = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(6)));
        setLng(Number(pos.coords.longitude.toFixed(6)));
        if (!address) setAddress(`GPS: ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`);
      },
      () => setError('Unable to fetch GPS location. Please enter address manually.')
    );
  };

  const saveOfflineDraft = async () => {
    const localUuid = crypto.randomUUID();
    await db.drafts.add({
      localUuid,
      title,
      description,
      category,
      address,
      area,
      lat,
      lng,
      syncStatus: 'PENDING',
      createdAt: new Date().toISOString()
    });
    setSavedOffline(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!navigator.onLine) {
      await saveOfflineDraft();
      return;
    }

    if (!user) {
      navigate('/login');
      return;
    }

    setBusy(true);
    try {
      const localUuid = crypto.randomUUID();
      const created = await apiFetch<ComplaintView>('/complaints', {
        method: 'POST',
        body: JSON.stringify({ title, description, category, lat, lng, address, area, localUuid })
      });
      if (photo) {
        await uploadComplaintImage(created.id, photo, 'report');
      }
      setCreatedCode(created.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit complaint');
    } finally {
      setBusy(false);
    }
  };

  if (createdCode) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border border-emerald-200 p-8 text-center shadow-sm">
          <CheckCircle2 className="w-14 h-14 text-[#13845B] mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-slate-900">Complaint Registered!</h1>
          <p className="text-sm text-slate-600 mt-2">Your unique tracking code is:</p>
          <div className="mt-3 inline-block px-5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 font-mono text-xl font-extrabold text-[#13845B]">
            {createdCode}
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => navigate('/dashboard')}
              className="px-5 py-2.5 rounded-xl bg-[#13845B] text-white font-semibold text-sm min-h-[44px]"
            >
              Go to Dashboard
            </button>
            <button
              onClick={() => {
                setCreatedCode(null);
                setTitle('');
                setDescription('');
                setAddress('');
                setPhoto(null);
              }}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm min-h-[44px]"
            >
              Report Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (savedOffline) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border border-amber-200 p-8 text-center shadow-sm">
          <WifiOff className="w-14 h-14 text-amber-600 mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-slate-900">Saved as Offline Draft</h1>
          <p className="text-sm text-slate-600 mt-2">
            Stored safely in IndexedDB. It will auto-sync when you reconnect.
          </p>
          <button
            onClick={() => navigate('/drafts')}
            className="mt-6 px-5 py-2.5 rounded-xl bg-amber-600 text-white font-semibold text-sm min-h-[44px]"
          >
            View Offline Drafts
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">Report a Community Problem</h1>
      <p className="text-sm text-slate-600 mt-1">
        Provide clear details and a photo so municipal crews can resolve it fast.
      </p>

      {error && (
        <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Problem Title *</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            placeholder="e.g., Deep pothole near bus stop"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Ward / Area *</label>
            <input
              required
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              placeholder="Ward 42"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            placeholder="Describe the issue, landmark, and severity..."
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-700">Location Address *</label>
            <button
              type="button"
              onClick={detectGps}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#13845B] hover:underline"
            >
              <MapPin className="w-3.5 h-3.5" /> Use My GPS
            </button>
          </div>
          <input
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            placeholder="Street name, landmark..."
          />
          <p className="text-[11px] text-slate-400 mt-1">Coordinates: {lat}, {lng}</p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Photo Evidence (Optional)</label>
          <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-slate-300 cursor-pointer hover:bg-slate-50 text-sm text-slate-600">
            <Camera className="w-4 h-4" />
            <span>{photo ? photo.name : 'Choose or capture photo'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setPhoto(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="submit"
            disabled={busy}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#13845B] hover:bg-[#0f6b49] text-white font-bold text-sm min-h-[44px] disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            {busy ? 'Submitting...' : 'Submit Complaint'}
          </button>
          <button
            type="button"
            onClick={saveOfflineDraft}
            className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm min-h-[44px]"
          >
            <WifiOff className="w-4 h-4" /> Save Draft
          </button>
        </div>
      </form>
    </div>
  );
}
