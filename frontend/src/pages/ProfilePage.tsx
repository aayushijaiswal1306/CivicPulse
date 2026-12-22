import { useState } from 'react';
import { User, Save, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { UserSummary } from '../types';

export function ProfilePage() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [ward, setWard] = useState(user?.ward || '');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setSaved(false);
    setError('');
    try {
      await apiFetch<UserSummary>('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ name, phone, ward })
      });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-[#0B2545] text-white text-2xl font-extrabold flex items-center justify-center shrink-0">
          {user?.name?.charAt(0).toUpperCase() || <User className="w-7 h-7" />}
        </div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">{user?.name}</h1>
          <p className="text-sm text-slate-500">{user?.email}</p>
          <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1769D2] text-xs font-bold">
            {user?.role.replace('_', ' ')}
          </span>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
        <h2 className="font-bold text-[#172B4D] text-lg">Account Details</h2>
        {error && <p className="text-sm text-[#E5484D]">{error}</p>}
        {saved && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-[#16A36A]/30 text-[#16A36A] text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Profile updated successfully.
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#172B4D] mb-1">Full Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#172B4D] mb-1">Phone Number</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#172B4D] mb-1">Ward / Area</label>
            <input
              value={ward}
              onChange={(e) => setWard(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1769D2] hover:bg-[#1458b3] text-white font-bold text-sm min-h-[44px]"
        >
          <Save className="w-4 h-4" /> {busy ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
