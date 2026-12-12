import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Leaf, Menu, X, Bell, LogOut, Shield, Wrench, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../api/client';

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isAdminRoute = location.pathname.startsWith('/admin');
  const isOfficerRoute = location.pathname.startsWith('/officer');

  const headerBg = isAdminRoute
    ? 'bg-[#3187D5] text-white'
    : isOfficerRoute
    ? 'bg-[#F39C32] text-slate-950'
    : 'bg-[#13845B] text-white';

  const { data: unread } = useQuery({
    queryKey: ['unread-count', user?.id],
    queryFn: () => apiFetch<{ count: number }>('/notifications/unread-count'),
    enabled: !!user,
    refetchInterval: 15000
  });

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/');
  };

  const links = isAdminRoute
    ? [
        { to: '/admin', label: 'Command Desk' },
        { to: '/explore', label: 'All Grievances' },
        { to: '/notifications', label: 'Alerts' }
      ]
    : isOfficerRoute
    ? [
        { to: '/officer', label: 'Work Orders' },
        { to: '/notifications', label: 'Alerts' }
      ]
    : [
        { to: '/', label: 'Home' },
        { to: '/explore', label: 'Explore' },
        { to: '/report', label: 'Report Problem' },
        { to: '/track', label: 'Track' },
        { to: '/drafts', label: 'Offline Drafts' },
        { to: '/about', label: 'About' }
      ];

  return (
    <header className={`${headerBg} sticky top-0 z-40 shadow-sm`}>
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg tracking-tight shrink-0">
          {isAdminRoute ? (
            <Shield className="w-6 h-6" />
          ) : isOfficerRoute ? (
            <Wrench className="w-6 h-6" />
          ) : (
            <Leaf className="w-6 h-6" />
          )}
          <span>
            {isAdminRoute ? 'CivicPulse HQ' : isOfficerRoute ? 'CivicPulse Field' : 'CivicPulse'}
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-5 text-sm font-medium">
          {links.map((l) => (
            <Link key={l.to} to={l.to} className="hover:opacity-80 transition-opacity py-2">
              {l.label}
            </Link>
          ))}
          {user?.role === 'CITIZEN' && (
            <Link to="/dashboard" className="hover:opacity-80 py-2">
              My Dashboard
            </Link>
          )}
          {user?.role === 'MUNICIPAL_OFFICER' && !isAdminRoute && (
            <Link to="/admin" className="hover:opacity-80 py-2">
              Admin Desk
            </Link>
          )}
          {user?.role === 'FIELD_OFFICER' && !isOfficerRoute && (
            <Link to="/officer" className="hover:opacity-80 py-2">
              Officer Desk
            </Link>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Link
                to="/notifications"
                className="relative p-2 rounded-lg hover:bg-black/10 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {(unread?.count ?? 0) > 0 && (
                  <span className="absolute top-1.5 right-1.5 bg-red-600 text-white text-[10px] font-bold px-1.5 rounded-full">
                    {unread?.count}
                  </span>
                )}
              </Link>
              <span className="text-xs font-medium opacity-90 flex items-center gap-1">
                <User className="w-4 h-4" />
                {user.name.split(' ')[0]}
              </span>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-black/15 hover:bg-black/25 text-xs font-semibold min-h-[44px]"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="px-4 py-2 rounded-lg bg-white text-[#13845B] font-semibold text-sm hover:bg-emerald-50 min-h-[44px] flex items-center"
            >
              Sign In
            </Link>
          )}
        </div>

        <button
          onClick={() => setOpen(!open)}
          className="md:hidden p-2 rounded-lg hover:bg-black/10 min-h-[44px] min-w-[44px] flex items-center justify-center"
          aria-label="Toggle menu"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-white/15 px-4 py-3 space-y-1">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className="block px-3 py-3 rounded-lg hover:bg-black/10 text-sm font-medium"
            >
              {l.label}
            </Link>
          ))}
          {user ? (
            <>
              <Link
                to="/notifications"
                onClick={() => setOpen(false)}
                className="block px-3 py-3 rounded-lg hover:bg-black/10 text-sm font-medium"
              >
                Notifications ({unread?.count ?? 0})
              </Link>
              <button
                onClick={handleLogout}
                className="w-full text-left px-3 py-3 rounded-lg hover:bg-black/10 text-sm font-semibold"
              >
                Logout ({user.name})
              </button>
            </>
          ) : (
            <Link
              to="/login"
              onClick={() => setOpen(false)}
              className="block px-3 py-3 rounded-lg bg-white text-[#13845B] font-semibold text-center text-sm mt-2"
            >
              Sign In / Register
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
