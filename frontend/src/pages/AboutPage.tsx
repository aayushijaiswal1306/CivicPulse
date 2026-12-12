import { Leaf, Mail, Phone, MapPin } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-2 text-[#13845B] font-bold text-xl mb-3">
          <Leaf className="w-6 h-6" /> About CivicPulse
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          CivicPulse is a community-driven municipal problem reporting and resolution platform.
          Built with a Java Spring Boot backend and a mobile-first React frontend, it connects citizens,
          municipal command desks, and field engineering crews with transparent SLA tracking and
          two-level verification.
        </p>
        <div className="mt-6 pt-6 border-t border-slate-200 grid sm:grid-cols-3 gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-[#13845B]" /> support@civicpulse.org</div>
          <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-[#13845B]" /> 1800-CIVIC-PULSE</div>
          <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-[#13845B]" /> Municipal HQ, Ward 42</div>
        </div>
      </div>
    </div>
  );
}
