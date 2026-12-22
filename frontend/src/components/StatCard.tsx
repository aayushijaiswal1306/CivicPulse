interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  accent?: 'navy' | 'amber' | 'blue' | 'green' | 'red';
  trend?: string;
}

const ACCENT_MAP = {
  navy: 'bg-[#0B2545]/10 text-[#0B2545]',
  amber: 'bg-[#F2A900]/15 text-[#B47B00]',
  blue: 'bg-[#2878D0]/15 text-[#1769D2]',
  green: 'bg-[#16A36A]/15 text-[#16A36A]',
  red: 'bg-[#E5484D]/15 text-[#E5484D]'
};

export function StatCard({ label, value, icon: Icon, accent = 'navy', trend }: StatCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md transition-all duration-200">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
          <p className="text-3xl font-extrabold text-[#172B4D] mt-2 tracking-tight">{value}</p>
        </div>
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${ACCENT_MAP[accent]}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      {trend && (
        <p className="mt-3 text-xs font-medium text-slate-500">{trend}</p>
      )}
    </div>
  );
}
