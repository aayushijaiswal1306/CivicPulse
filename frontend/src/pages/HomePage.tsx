import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Leaf, ArrowRight, MapPin, ThumbsUp, ShieldCheck, BellRing,
  BarChart3, WifiOff, Clock, CheckCircle2, Camera, Users
} from 'lucide-react';
import { apiFetch } from '../api/client';
import type { AnalyticsSummary, ComplaintView } from '../types';
import { StatusBadge } from '../components/StatusBadge';

const FEATURES = [
  'Role-based JWT Auth (Citizen, Admin, Field Officer)',
  'Geo-tagged Problem Reporting with Photo Upload',
  'Unique CP-#### Complaint Registration',
  'Community Support & Priority Voting',
  'Municipal Admin Triage & Squad Dispatch',
  'Rugged Field Officer Work-Order Desk',
  'Two-Level Verification (L1 Officer + L2 Citizen)',
  'Verified Complaint Closure & History',
  'Interactive Analytics & Charts',
  'Real-Time Status & Overdue Notifications',
  'Community Priority Ranking',
  'Hourly Java SLA Escalation Scheduler',
  'Before/After Photo Evidence Gallery',
  'Recurring Problem Hotspot Detection',
  'Offline Drafting & Auto-Sync (IndexedDB)'
];

export function HomePage() {
  const { data: stats } = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: () => apiFetch<AnalyticsSummary>('/analytics/summary')
  });

  const { data: complaints = [] } = useQuery({
    queryKey: ['complaints-public'],
    queryFn: () => apiFetch<ComplaintView[]>('/complaints')
  });

  return (
    <div className="min-h-screen flex flex-col">
      {/* Hero */}
      <section className="bg-gradient-to-br from-[#13845B] via-[#0f6b49] to-[#0a4d34] text-white py-14 md:py-20 px-4">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-10 items-center">
          <div>
            <div className="inline-flex items-center gap-2 bg-white/15 px-3 py-1.5 rounded-full text-xs font-semibold mb-5">
              <Leaf className="w-4 h-4 text-emerald-200" />
              Report Problems. Unite Communities. Build a Cleaner Tomorrow.
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold leading-tight tracking-tight">
              Your Community. Your Voice. Your Responsibility.
            </h1>
            <p className="mt-4 text-emerald-50/90 text-base sm:text-lg max-w-xl">
              Report local problems, support your community and work together to create cleaner, safer and better neighbourhoods.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/report"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-[#13845B] font-bold text-sm hover:bg-emerald-50 transition-colors min-h-[44px]"
              >
                Report a Problem <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-900/40 border border-white/30 text-white font-semibold text-sm hover:bg-emerald-900/60 transition-colors min-h-[44px]"
              >
                Explore Complaints
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/10 backdrop-blur rounded-2xl p-5 border border-white/15">
              <p className="text-emerald-200 text-xs font-semibold uppercase">Total Reports</p>
              <p className="text-3xl font-extrabold mt-1">{stats?.total ?? '—'}</p>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-2xl p-5 border border-white/15">
              <p className="text-emerald-200 text-xs font-semibold uppercase">Verified Closed</p>
              <p className="text-3xl font-extrabold mt-1">{stats?.closed ?? '—'}</p>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-2xl p-5 border border-white/15">
              <p className="text-emerald-200 text-xs font-semibold uppercase">Recurring Hotspots</p>
              <p className="text-3xl font-extrabold mt-1">{stats?.recurring?.length ?? 0}</p>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-2xl p-5 border border-white/15">
              <p className="text-emerald-200 text-xs font-semibold uppercase">Active Portals</p>
              <p className="text-3xl font-extrabold mt-1">3</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-12 px-4 max-w-6xl mx-auto w-full">
        <h2 className="text-2xl font-bold text-slate-900 text-center">How CivicPulse Works</h2>
        <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { icon: Camera, title: '1. Report & Geo-Tag', desc: 'Snap a photo, pin GPS or address, and get a unique CP-#### tracking code.' },
            { icon: ThumbsUp, title: '2. Community Support', desc: 'Neighbors upvote urgent issues to raise priority in the municipal queue.' },
            { icon: ShieldCheck, title: '3. Admin Dispatch', desc: 'HQ triages, assigns a department & field engineer with a binding SLA.' },
            { icon: CheckCircle2, title: '4. Two-Level Verify', desc: 'Field crew submits after-repair evidence; citizens confirm before closure.' }
          ].map((step) => (
            <div key={step.title} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <step.icon className="w-8 h-8 text-[#13845B] mb-3" />
              <h3 className="font-bold text-slate-900">{step.title}</h3>
              <p className="text-sm text-slate-600 mt-1">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Complaints */}
      <section className="py-10 px-4 bg-white border-y border-slate-200">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-slate-900">Recent Community Reports</h2>
            <Link to="/explore" className="text-sm font-semibold text-[#13845B] hover:underline">
              View all →
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {complaints.slice(0, 6).map((c) => (
              <Link
                key={c.id}
                to={`/complaints/${c.id}`}
                className="block rounded-xl border border-slate-200 p-4 hover:border-[#13845B] transition-colors bg-slate-50/50"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-mono font-bold text-[#13845B]">{c.code}</span>
                  <StatusBadge status={c.status} />
                </div>
                <h3 className="font-semibold text-slate-900 line-clamp-1">{c.title}</h3>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 shrink-0" /> {c.area} • {c.category}
                </p>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <ThumbsUp className="w-3.5 h-3.5" /> {c.voteCount} votes
                  </span>
                  <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 15 Features */}
      <section className="py-12 px-4 max-w-6xl mx-auto w-full">
        <h2 className="text-2xl font-bold text-slate-900 text-center">All 15 CivicPulse Capabilities</h2>
        <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {FEATURES.map((f, idx) => (
            <div key={f} className="flex items-start gap-2.5 bg-white p-3.5 rounded-xl border border-slate-200 text-sm">
              <span className="w-6 h-6 rounded-full bg-emerald-100 text-[#13845B] font-bold text-xs flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <span className="text-slate-700 font-medium">{f}</span>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-auto bg-slate-900 text-slate-300 py-8 px-4 text-sm">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-bold text-white">
            <Leaf className="w-5 h-5 text-emerald-400" /> CivicPulse
          </div>
          <p className="text-xs text-slate-400 text-center">
            Java Spring Boot + React TypeScript • Built for transparent civic governance.
          </p>
          <div className="flex gap-4 text-xs">
            <Link to="/about" className="hover:text-white">About</Link>
            <Link to="/track" className="hover:text-white">Track</Link>
            <Link to="/login" className="hover:text-white">Portals</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
