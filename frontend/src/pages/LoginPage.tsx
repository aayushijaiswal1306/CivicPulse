import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Wrench, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CivicConnectLogo } from '../components/CivicConnectLogo';

export function LoginPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [ward, setWard] = useState('Ward 42');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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
    if (mode === 'register' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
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
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center py-8">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
        <div className="mb-5">
          <CivicConnectLogo variant="dark" />
        </div>
        <p className="text-sm text-slate-600 mb-6">
          Sign in to access your Citizen, Municipal Administrator, or Field Officer workspace.
        </p>

        <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              mode === 'login' ? 'bg-[#0B2545] text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`py-2.5 rounded-lg text-sm font-semibold transition-colors ${
              mode === 'register' ? 'bg-[#0B2545] text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            Register Citizen
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-[#E5484D]/30 text-[#E5484D] text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#172B4D] mb-1">Full Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1769D2]"
                  placeholder="Aarav Sharma"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172B4D] mb-1">Phone</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1769D2]"
                    placeholder="+91-98..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172B4D] mb-1">Ward</label>
                  <input
                    value={ward}
                    onChange={(e) => setWard(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1769D2]"
                    placeholder="Ward 42"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#172B4D] mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1769D2]"
              placeholder="you@civicpulse.org"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#172B4D] mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1769D2]"
              placeholder="••••••••"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-[#172B4D] mb-1">Confirm Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1769D2]"
                placeholder="••••••••"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 rounded-xl bg-[#1769D2] hover:bg-[#1458b3] text-white font-bold text-sm min-h-[44px] transition-colors disabled:opacity-60"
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
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#16A36A]/30 bg-emerald-50 text-[#0B2545] text-xs font-semibold hover:bg-emerald-100 min-h-[44px]"
            >
              <span className="flex items-center gap-2"><User className="w-4 h-4 text-[#16A36A]" /> Citizen Demo</span>
              <span className="text-slate-500">citizen@civicpulse.org</span>
            </button>
            <button
              type="button"
              onClick={() => quickLogin('admin@civicpulse.org', 'Admin@123')}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#1769D2]/30 bg-blue-50 text-[#0B2545] text-xs font-semibold hover:bg-blue-100 min-h-[44px]"
            >
              <span className="flex items-center gap-2"><Shield className="w-4 h-4 text-[#1769D2]" /> Municipal Admin</span>
              <span className="text-slate-500">admin@civicpulse.org</span>
            </button>
            <button
              type="button"
              onClick={() => quickLogin('officer.ward42@civicpulse.org', 'Officer@123')}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#F2A900]/40 bg-amber-50 text-[#0B2545] text-xs font-semibold hover:bg-amber-100 min-h-[44px]"
            >
              <span className="flex items-center gap-2"><Wrench className="w-4 h-4 text-[#B47B00]" /> Field Officer (Ward 42)</span>
              <span className="text-slate-500">officer.ward42@civicpulse.org</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
