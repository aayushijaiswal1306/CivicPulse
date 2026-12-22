import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  LayoutDashboard, PlusCircle, Search, Map, Users, FileText,
  BarChart3, User, Bell, LogOut, Menu, X, ChevronLeft, ChevronRight,
  Shield, Wrench, WifiOff, ThumbsUp, CheckCircle2, Info, Check
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../api/client';
import type { NotificationItem } from '../types';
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
  const [notifOpen, setNotifOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: unread } = useQuery({
    queryKey: ['unread-count', user?.id],
    queryFn: () => apiFetch<{ count: number }>('/notifications/unread-count'),
    enabled: !!user,
    refetchInterval: 15000
  });

  const { data: recentNotifs = [] } = useQuery({
    queryKey: ['notifications-dropdown', user?.id],
    queryFn: () => apiFetch<NotificationItem[]>('/notifications'),
    enabled: !!user && notifOpen
  });

  const markAllMutation = useMutation({
    mutationFn: () => apiFetch('/notifications/read-all', { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['unread-count'] });
      qc.invalidateQueries({ queryKey: ['notifications-dropdown'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    }
  });

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const handleHeaderSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!headerSearch.trim()) return;
    navigate(`/explore?q=${encodeURIComponent(headerSearch.trim())}`);
  };

  const navItems: NavItem[] = [
    { to: user ? '/dashboard' : '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/report', label: 'Report Complaint', icon: PlusCircle },
    { to: '/track', label: 'Track Complaint', icon: Search },
    { to: '/map', label: 'Map View', icon: Map },
    { to: '/explore', label: 'Community Feed', icon: Users },
    { to: '/voting', label: 'Priority Voting', icon: ThumbsUp },
    { to: '/verification', label: 'Verifications', icon: CheckCircle2 },
    ...(user ? [{ to: '/my-complaints', label: 'My Complaints', icon: FileText }] : []),
    ...(user?.role === 'MUNICIPAL_OFFICER'
      ? [
          { to: '/admin', label: 'Admin Desk', icon: Shield },
          { to: '/analytics', label: 'Analytics', icon: BarChart3 }
        ]
      : []),
    ...(user?.role === 'FIELD_OFFICER'
      ? [{ to: '/officer', label: 'Officer Desk', icon: Wrench }]
      : []),
    { to: '/drafts', label: 'Offline Drafts', icon: WifiOff },
    ...(user
      ? [
          { to: '/notifications', label: 'Notifications', icon: Bell, badge: unread?.count ?? 0 },
          { to: '/profile', label: 'Profile', icon: User }
        ]
      : []),
    { to: '/about', label: 'About & Contact', icon: Info }
  ];

  const isActive = (path: string) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="relative flex flex-col h-full bg-[#0B2545] text-white overflow-hidden">
      {/* Top Logo Area */}
      <div className="px-4 py-4 flex items-center justify-between border-b border-white/10 shrink-0">
        <Link to="/" onClick={() => setMobileOpen(false)} className="flex-1 flex justify-center overflow-hidden">
          <CivicConnectLogo
            variant="light"
            collapsed={!isMobile && collapsed}
            showTagline={!collapsed || isMobile}
            layout="stacked"
          />
        </Link>
        {!isMobile && (
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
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

      {/* Nav Links */}
      <nav className="relative z-10 flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {navItems.map((item) => {
          const active = isActive(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 min-h-[42px] ${
                active
                  ? 'bg-[#1769D2] text-white shadow-sm'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <item.icon className="w-4 h-4 shrink-0" />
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

      {/* Bottom Auth + Skyline Watermark */}
      <div className="relative z-10 p-3 border-t border-white/10 shrink-0">
        {user ? (
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-[#E5484D]/20 hover:text-white transition-colors min-h-[42px]"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {(!collapsed || isMobile) && <span>Logout</span>}
          </button>
        ) : (
          <Link
            to="/login"
            onClick={() => setMobileOpen(false)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold bg-[#1769D2] hover:bg-[#1458b3] text-white transition-colors min-h-[42px]"
          >
            {!collapsed || isMobile ? 'Sign In / Register' : 'Sign In'}
          </Link>
        )}
      </div>

      {/* Subtle City Skyline Watermark at bottom of sidebar */}
      <svg
        className="pointer-events-none absolute bottom-0 left-0 right-0 w-full opacity-10"
        viewBox="0 0 240 60"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M0 60V42H18V28H34V42H46V18H68V42H80V26H104V42H118V12H144V42H160V24H182V42H198V30H220V42H240V60H0Z"
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#172B4D]">
      {/* Fixed Full-Height Desktop Sidebar — always covers bottom on scroll */}
      <aside
        className={`hidden md:block fixed inset-y-0 left-0 z-40 transition-all duration-200 ${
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

      {/* Main Column offset by fixed sidebar */}
      <div
        className={`min-h-screen flex flex-col transition-all duration-200 ${
          collapsed ? 'md:pl-[76px]' : 'md:pl-64'
        }`}
      >
        {/* Top Utility Header */}
        <header className="h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-xl text-[#0B2545] hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Open navigation"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="md:hidden">
              <CivicConnectLogo variant="dark" showTagline={false} layout="inline" />
            </div>

            <form onSubmit={handleHeaderSearch} className="hidden md:flex items-center max-w-md w-full relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5" />
              <input
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder="Search complaints by code, title, or ward..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-[#F5F8FC] border border-slate-200 text-xs text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#1769D2]"
              />
            </form>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {user ? (
              <>
                <div className="relative">
                  <button
                    onClick={() => setNotifOpen(!notifOpen)}
                    className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
                    aria-label="Notifications dropdown"
                  >
                    <Bell className="w-5 h-5" />
                    {(unread?.count ?? 0) > 0 && (
                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#E5484D] text-white text-[10px] font-bold flex items-center justify-center">
                        {unread?.count}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden">
                      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                        <span className="font-bold text-xs text-[#172B4D]">Notifications</span>
                        <button
                          onClick={() => markAllMutation.mutate()}
                          className="text-[11px] font-semibold text-[#1769D2] hover:underline inline-flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" /> Mark all read
                        </button>
                      </div>
                      <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                        {recentNotifs.length === 0 ? (
                          <p className="p-4 text-xs text-slate-400 text-center">No notifications</p>
                        ) : (
                          recentNotifs.slice(0, 5).map((n) => (
                            <Link
                              key={n.id}
                              to={n.complaintId ? `/complaints/${n.complaintId}` : '/notifications'}
                              onClick={() => setNotifOpen(false)}
                              className={`block px-4 py-2.5 text-xs hover:bg-slate-50 ${
                                n.read ? 'text-slate-500' : 'bg-blue-50/50 text-[#172B4D] font-medium'
                              }`}
                            >
                              <p className="line-clamp-2">{n.message}</p>
                              <span className="text-[10px] text-slate-400">
                                {new Date(n.createdAt).toLocaleString()}
                              </span>
                            </Link>
                          ))
                        )}
                      </div>
                      <Link
                        to="/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="block text-center py-2.5 text-xs font-bold text-[#1769D2] bg-slate-50 hover:bg-slate-100 border-t border-slate-100"
                      >
                        View All Notifications
                      </Link>
                    </div>
                  )}
                </div>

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
