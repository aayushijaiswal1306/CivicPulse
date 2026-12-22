import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard, PlusCircle, Search, Map, Users, FileText,
  BarChart3, User, Bell, LogOut, Menu, X, ChevronLeft, ChevronRight,
  Shield, Wrench, WifiOff
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../api/client';
import { CivicConnectLogo } from './CivicConnectLogo';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const { data: unread } = useQuery({
    queryKey: ['unread-count', user?.id],
    queryFn: () => apiFetch<{ count: number }>('/notifications/unread-count'),
    enabled: !!user,
    refetchInterval: 15000
  });

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const navItems: NavItem[] = [
    {
      to: user ? '/dashboard' : '/',
      label: 'Dashboard',
      icon: LayoutDashboard
    },
    { to: '/report', label: 'Report Complaint', icon: PlusCircle },
    { to: '/track', label: 'Track Complaint', icon: Search },
    { to: '/map', label: 'Map View', icon: Map },
    { to: '/explore', label: 'Community Feed', icon: Users },
    ...(user
      ? [{ to: '/my-complaints', label: 'My Complaints', icon: FileText }]
      : []),
    ...(user?.role === 'MUNICIPAL_OFFICER'
      ? [
          { to: '/analytics', label: 'Analytics', icon: BarChart3 },
          { to: '/admin', label: 'Admin Desk', icon: Shield }
        ]
      : []),
    ...(user?.role === 'FIELD_OFFICER'
      ? [{ to: '/officer', label: 'Field Work Orders', icon: Wrench }]
      : []),
    { to: '/drafts', label: 'Offline Drafts', icon: WifiOff },
    ...(user
      ? [
          {
            to: '/notifications',
            label: 'Notifications',
            icon: Bell,
            badge: unread?.count ?? 0
          },
          { to: '/profile', label: 'Profile', icon: User }
        ]
      : [])
  ];

  const isActive = (path: string) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="flex flex-col h-full bg-[#0B2545] text-white">
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
        <Link to="/" onClick={() => setMobileOpen(false)} className="overflow-hidden">
          <CivicConnectLogo variant="light" collapsed={!isMobile && collapsed} showTagline={!collapsed || isMobile} />
        </Link>
        {!isMobile && (
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
        {isMobile && (
          <button
            onClick={() => setMobileOpen(false)}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const active = isActive(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 min-h-[44px] ${
                active
                  ? 'bg-[#1769D2] text-white shadow-sm'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <item.icon className="w-5 h-5 shrink-0" />
                {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
              </span>
              {(!collapsed || isMobile) && item.badge !== undefined && item.badge > 0 && (
                <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-[#E5484D] text-white">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 shrink-0">
        {user ? (
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-[#E5484D]/20 hover:text-white transition-colors min-h-[44px]"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {(!collapsed || isMobile) && <span>Logout</span>}
          </button>
        ) : (
          <Link
            to="/login"
            onClick={() => setMobileOpen(false)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold bg-[#1769D2] hover:bg-[#1458b3] text-white transition-colors min-h-[44px]"
          >
            {!collapsed || isMobile ? 'Sign In / Register' : 'Sign In'}
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F8FC] text-[#172B4D]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:block shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-[#0B2545]/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            <SidebarContent isMobile />
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Header */}
        <header className="h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-xl text-[#0B2545] hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Open navigation"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="md:hidden">
              <CivicConnectLogo variant="dark" showTagline={false} />
            </div>
            <div className="hidden md:flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="inline-block w-2 h-2 rounded-full bg-[#16A36A]" />
              <span>CivicConnect Platform</span>
              {user && (
                <>
                  <span>•</span>
                  <span className="text-[#172B4D] font-semibold">
                    {user.role.replace('_', ' ')}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/report"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1769D2] hover:bg-[#1458b3] text-white text-xs font-semibold transition-colors shadow-xs min-h-[40px]"
            >
              <PlusCircle className="w-4 h-4" /> Report Issue
            </Link>

            {user ? (
              <>
                <Link
                  to="/notifications"
                  className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {(unread?.count ?? 0) > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#E5484D] text-white text-[10px] font-bold flex items-center justify-center">
                      {unread?.count}
                    </span>
                  )}
                </Link>
                <Link
                  to="/profile"
                  className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50 transition-colors"
                >
                  <div className="w-7 h-7 rounded-lg bg-[#0B2545] text-white text-xs font-bold flex items-center justify-center">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden sm:inline text-xs font-semibold text-[#172B4D] max-w-[120px] truncate">
                    {user.name}
                  </span>
                </Link>
              </>
            ) : (
              <Link
                to="/login"
                className="px-4 py-2 rounded-xl bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#133866] transition-colors min-h-[40px] flex items-center"
              >
                Sign In
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-up">
          {children}
        </main>
      </div>
    </div>
  );
}
