interface LogoProps {
  variant?: 'dark' | 'light';
  collapsed?: boolean;
  showTagline?: boolean;
  layout?: 'stacked' | 'inline';
}

export function CivicConnectLogo({
  variant = 'light',
  collapsed = false,
  showTagline = true,
  layout = 'stacked'
}: LogoProps) {
  const titleColor = variant === 'light' ? 'text-white' : 'text-[#0B2545]';
  const taglineColor = variant === 'light' ? 'text-slate-300' : 'text-slate-500';
  const buildingPrimary = variant === 'light' ? '#FFFFFF' : '#0B2545';
  const buildingSecondary = variant === 'light' ? '#E2E8F0' : '#1769D2';

  return (
    <div
      className={`select-none ${
        layout === 'stacked' && !collapsed
          ? 'flex flex-col items-center text-center gap-1'
          : 'inline-flex items-center gap-2.5'
      }`}
    >
      <svg
        width={collapsed ? 32 : layout === 'stacked' ? 54 : 36}
        height={collapsed ? 32 : layout === 'stacked' ? 42 : 30}
        viewBox="0 0 72 54"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Clean Modern City Skyline */}
        <rect x="10" y="24" width="8" height="20" rx="1" fill={buildingSecondary} />
        <rect x="20" y="15" width="10" height="29" rx="1" fill={buildingPrimary} />
        <rect x="32" y="6" width="11" height="38" rx="1" fill={buildingPrimary} />
        <rect x="45" y="18" width="9" height="26" rx="1" fill={buildingSecondary} />
        <rect x="56" y="26" width="7" height="18" rx="1" fill={buildingPrimary} opacity="0.85" />
        {/* Crisp Windows */}
        <rect x="22.5" y="19" width="2" height="2.5" rx="0.4" fill="#1769D2" />
        <rect x="26" y="19" width="2" height="2.5" rx="0.4" fill="#1769D2" />
        <rect x="34.5" y="11" width="2.2" height="2.8" rx="0.4" fill="#1769D2" />
        <rect x="38.5" y="11" width="2.2" height="2.8" rx="0.4" fill="#1769D2" />
        <rect x="34.5" y="17" width="2.2" height="2.8" rx="0.4" fill="#1769D2" />
        <rect x="38.5" y="17" width="2.2" height="2.8" rx="0.4" fill="#1769D2" />
        {/* Two Lush Green Leaves arcing across skyline base */}
        <path
          d="M11 45C19 34 32 30 48 31C41 42 29 48 16 48C13.5 48 12 46.8 11 45Z"
          fill="#16A36A"
        />
        <path
          d="M34 45C42 35 53 31 64 29C59 39 50 47 38 47C36 47 34.8 46.2 34 45Z"
          fill="#22C55E"
        />
        <path
          d="M14 45.5C24 40 35 36.5 45 33.5"
          stroke="#FFFFFF"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>

      {!collapsed && (
        <div className="leading-tight">
          <div className={`font-extrabold ${layout === 'stacked' ? 'text-xl' : 'text-lg'} tracking-tight ${titleColor}`}>
            CivicConnect
          </div>
          {showTagline && (
            <div className={`text-[10px] font-medium tracking-wide ${taglineColor}`}>
              Cleaner City. Happier You.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
