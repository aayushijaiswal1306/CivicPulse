import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Leaf, Shield, Wrench, User } from 'lucide-react';

export function LoginPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [ward, setWard] = useState('Ward 42');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const redirectByRole = (role: string) => {
    if (role === 'MUNICIPAL_OFFICER') navigate('/admin');
    else if (role === 'FIELD_OFFICER') navigate('/officer');
    else navigate('/dashboard');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const u =
        mode === 'login'
          ? await login(email, password)
          : await register({ name, email, phone, password, ward });
      redirectByRole(u.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPass: string) => {
    setError('');
    setBusy(true);
    try {
      const u = await login(demoEmail, demoPass);
      redirectByRole(u.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex items-center gap-2 text-[#13845B] font-bold text-xl mb-2">
          <Leaf className="w-6 h-6" /> CivicPulse Portal
        </div>
        <p className="text-sm text-slate-600 mb-6">
          Sign in to access your Citizen, Municipal Admin, or Field Officer desk.
        </p>

        <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Register Citizen
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  placeholder="Aarav Sharma"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    placeholder="+91-98..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ward</label>
                  <input
                    value={ward}
                    onChange={(e) => setWard(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    placeholder="Ward 42"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              placeholder="you@civicpulse.org"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 rounded-xl bg-[#13845B] hover:bg-[#0f6b49] text-white font-bold text-sm min-h-[44px] disabled:opacity-60"
          >
            {busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Citizen Account'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200">
          <p className="text-xs font-semibold text-slate-500 uppercase mb-3">Quick Demo Portal Access</p>
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => quickLogin('citizen@civicpulse.org', 'Citizen@123')}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs font-semibold hover:bg-emerald-100 min-h-[44px]"
            >
              <span className="flex items-center gap-2"><User className="w-4 h-4" /> Citizen Demo</span>
              <span>citizen@civicpulse.org</span>
            </button>
            <button
              type="button"
              onClick={() => quickLogin('admin@civicpulse.org', 'Admin@123')}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-900 text-xs font-semibold hover:bg-blue-100 min-h-[44px]"
            >
              <span className="flex items-center gap-2"><Shield className="w-4 h-4" /> Municipal Admin HQ</span>
              <span>admin@civicpulse.org</span>
            </button>
            <button
              type="button"
              onClick={() => quickLogin('officer.ward42@civicpulse.org', 'Officer@123')}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-orange-200 bg-orange-50 text-orange-900 text-xs font-semibold hover:bg-orange-100 min-h-[44px]"
            >
              <span className="flex items-center gap-2"><Wrench className="w-4 h-4" /> Field Officer (Ward 42)</span>
              <span>officer.ward42@civicpulse.org</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
