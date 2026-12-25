import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppShell } from './components/AppShell';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { ReportPage } from './pages/ReportPage';
import { ExplorePage } from './pages/ExplorePage';
import { MapViewPage } from './pages/MapViewPage';
import { ComplaintDetailPage } from './pages/ComplaintDetailPage';
import { CitizenDashboardPage } from './pages/CitizenDashboardPage';
import { AdminDeskPage } from './pages/AdminDeskPage';
import { AdminAnalyticsPage } from './pages/AdminAnalyticsPage';
import { OfficerDeskPage } from './pages/OfficerDeskPage';
import { TrackPage } from './pages/TrackPage';
import { CommunityVotingPage } from './pages/CommunityVotingPage';
import { VerificationPage } from './pages/VerificationPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { DraftsPage } from './pages/DraftsPage';
import { ProfilePage } from './pages/ProfilePage';
import { AboutPage } from './pages/AboutPage';
import type { Role } from './types';

const queryClient = new QueryClient();

function RequireRole({ role, children }: { role?: Role; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-sm text-slate-500">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Dedicated Standalone Municipal Officer Portal */}
            <Route
              path="/admin"
              element={
                <RequireRole role="MUNICIPAL_OFFICER">
                  <AdminDeskPage />
                </RequireRole>
              }
            />

            {/* Dedicated Standalone Field Officer Portal */}
            <Route
              path="/officer"
              element={
                <RequireRole role="FIELD_OFFICER">
                  <OfficerDeskPage />
                </RequireRole>
              }
            />

            {/* Existing Citizen Portal (100% Unchanged) */}
            <Route
              path="*"
              element={
                <AppShell>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/report" element={<ReportPage />} />
                    <Route path="/explore" element={<ExplorePage />} />
                    <Route path="/map" element={<MapViewPage />} />
                    <Route path="/complaints/:id" element={<ComplaintDetailPage />} />
                    <Route path="/track" element={<TrackPage />} />
                    <Route path="/voting" element={<CommunityVotingPage />} />
                    <Route path="/verification" element={<VerificationPage />} />
                    <Route path="/drafts" element={<DraftsPage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route
                      path="/dashboard"
                      element={
                        <RequireRole>
                          <CitizenDashboardPage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/my-complaints"
                      element={
                        <RequireRole>
                          <CitizenDashboardPage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/profile"
                      element={
                        <RequireRole>
                          <ProfilePage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/notifications"
                      element={
                        <RequireRole>
                          <NotificationsPage />
                        </RequireRole>
                      }
                    />
                    <Route
                      path="/analytics"
                      element={
                        <RequireRole role="MUNICIPAL_OFFICER">
                          <AdminAnalyticsPage />
                        </RequireRole>
                      }
                    />
                  </Routes>
                </AppShell>
              }
            />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
