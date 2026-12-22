import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, MapPin, WifiOff, CheckCircle2, Send, X } from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { apiFetch, uploadComplaintImage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { db } from '../db/dexie';
import type { ComplaintView } from '../types';

const CATEGORIES = [
  'Road Damage',
  'Garbage and Waste',
  'Water Leakage',
  'Drainage Problems',
  'Streetlight Issues',
  'Public Sanitation',
  'Other Community Problems'
];

function LocationPicker({
  lat,
  lng,
  onPick
}: {
  lat: number;
  lng: number;
  onPick: (newLat: number, newLng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    }
  });
  return <Marker position={[lat, lng]} />;
}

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
  const [photos, setPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [savedOffline, setSavedOffline] = useState(false);

  const handlePhotoChange = (files: FileList | null) => {
    if (!files) return;
    const arr = Array.from(files);
    setPhotos((prev) => [...prev, ...arr]);
    arr.forEach((f) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPreviews((prev) => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(f);
    });
  };

  const removePhoto = (idx: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const detectGps = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newLat = Number(pos.coords.latitude.toFixed(6));
        const newLng = Number(pos.coords.longitude.toFixed(6));
        setLat(newLat);
        setLng(newLng);
        if (!address) setAddress(`GPS: ${newLat}, ${newLng}`);
      },
      () => setError('Unable to fetch GPS location. Please click the map or enter address manually.')
    );
  };

  const saveOfflineDraft = async () => {
    const localUuid = crypto.randomUUID();
    await db.drafts.add({
      localUuid,
      title: title || 'Untitled Draft',
      description,
      category,
      address,
      area,
      lat,
      lng,
      photoDataUrl: previews[0],
      syncStatus: 'PENDING',
      createdAt: new Date().toISOString()
    });
    setSavedOffline(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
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
      for (const file of photos) {
        await uploadComplaintImage(created.id, file, 'report');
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
      <div className="max-w-lg mx-auto py-8">
        <div className="bg-white rounded-2xl border border-[#16A36A]/30 p-8 text-center shadow-sm">
          <CheckCircle2 className="w-14 h-14 text-[#16A36A] mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-[#172B4D]">Complaint Registered!</h1>
          <p className="text-sm text-slate-600 mt-2">Your unique tracking code is:</p>
          <div className="mt-3 inline-block px-5 py-2.5 rounded-xl bg-emerald-50 border border-[#16A36A]/30 font-mono text-xl font-extrabold text-[#16A36A]">
            {createdCode}
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => navigate('/dashboard')}
              className="px-5 py-2.5 rounded-xl bg-[#1769D2] text-white font-semibold text-sm min-h-[44px]"
            >
              Go to Dashboard
            </button>
            <button
              onClick={() => {
                setCreatedCode(null);
                setTitle('');
                setDescription('');
                setAddress('');
                setPhotos([]);
                setPreviews([]);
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
      <div className="max-w-lg mx-auto py-8">
        <div className="bg-white rounded-2xl border border-amber-200 p-8 text-center shadow-sm">
          <WifiOff className="w-14 h-14 text-[#F2A900] mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-[#172B4D]">Saved as Offline Draft</h1>
          <p className="text-sm text-slate-600 mt-2">
            Stored safely in IndexedDB. It will auto-sync when you reconnect.
          </p>
          <button
            onClick={() => navigate('/drafts')}
            className="mt-6 px-5 py-2.5 rounded-xl bg-[#F2A900] text-[#0B2545] font-bold text-sm min-h-[44px]"
          >
            View Offline Drafts
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-extrabold text-[#172B4D]">Report a Community Problem</h1>
      <p className="text-sm text-slate-500 mt-1">
        Provide clear details, pin the exact location on the map, and attach photographs.
      </p>

      {error && (
        <div className="mt-4 p-3 rounded-xl bg-red-50 border border-[#E5484D]/30 text-[#E5484D] text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-5 shadow-xs">
        <div>
          <label className="block text-xs font-semibold text-[#172B4D] mb-1">Problem Title *</label>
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
            <label className="block text-xs font-semibold text-[#172B4D] mb-1">Category *</label>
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
            <label className="block text-xs font-semibold text-[#172B4D] mb-1">Ward / Area *</label>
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
          <label className="block text-xs font-semibold text-[#172B4D] mb-1">Detailed Description *</label>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            placeholder="Describe the issue, landmark, and severity..."
          />
        </div>

        {/* Location & Interactive Map Picker */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[#172B4D]">Location Address &amp; Map Pin *</label>
            <button
              type="button"
              onClick={detectGps}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1769D2] hover:underline"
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
          <div className="h-48 rounded-xl overflow-hidden border border-slate-200">
            <MapContainer center={[lat, lng]} zoom={13} className="h-full w-full z-0">
              <TileLayer
                attribution="&copy; OpenStreetMap"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <LocationPicker
                lat={lat}
                lng={lng}
                onPick={(newLat, newLng) => {
                  setLat(newLat);
                  setLng(newLng);
                }}
              />
            </MapContainer>
          </div>
          <p className="text-[11px] text-slate-400">Click anywhere on the map to adjust pin • Coordinates: {lat}, {lng}</p>
        </div>

        {/* Multi-Photo Upload + Preview */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#172B4D]">Photographs (Multiple Supported)</label>
          <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-slate-300 cursor-pointer hover:bg-slate-50 text-sm text-slate-600">
            <Camera className="w-4 h-4 text-[#1769D2]" />
            <span>Add photos ({photos.length} selected)</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handlePhotoChange(e.target.files)}
            />
          </label>

          {previews.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-2">
              {previews.map((src, i) => (
                <div key={i} className="relative rounded-xl overflow-hidden border border-slate-200 h-24">
                  <img src={src} alt={`Preview ${i + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removePhoto(i)}
                    className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center"
                    aria-label="Remove photo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="submit"
            disabled={busy}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#1769D2] hover:bg-[#1458b3] text-white font-bold text-sm min-h-[44px] disabled:opacity-60"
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
