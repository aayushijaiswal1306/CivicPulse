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
  const buildingSecondary = variant === 'light' ? '#CBD5E1' : '#1769D2';

  return (
    <div
      className={`select-none ${
        layout === 'stacked' && !collapsed
          ? 'flex flex-col items-center text-center gap-1.5'
          : 'inline-flex items-center gap-2.5'
      }`}
    >
      <svg
        width={collapsed ? 32 : layout === 'stacked' ? 48 : 34}
        height={collapsed ? 32 : layout === 'stacked' ? 40 : 30}
        viewBox="0 0 64 52"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Modern City Skyline */}
        <rect x="8" y="22" width="9" height="22" rx="1.5" fill={buildingSecondary} opacity="0.9" />
        <rect x="19" y="12" width="11" height="32" rx="1.5" fill={buildingPrimary} />
        <rect x="32" y="6" width="12" height="38" rx="1.5" fill={buildingPrimary} />
        <rect x="46" y="18" width="9" height="26" rx="1.5" fill={buildingSecondary} opacity="0.9" />
        {/* Skyline windows */}
        <rect x="22" y="16" width="2" height="2.5" rx="0.4" fill="#1769D2" />
        <rect x="26" y="16" width="2" height="2.5" rx="0.4" fill="#1769D2" />
        <rect x="35" y="11" width="2.2" height="2.8" rx="0.4" fill="#1769D2" />
        <rect x="39.5" y="11" width="2.2" height="2.8" rx="0.4" fill="#1769D2" />
        <rect x="35" y="17" width="2.2" height="2.8" rx="0.4" fill="#1769D2" />
        <rect x="39.5" y="17" width="2.2" height="2.8" rx="0.4" fill="#1769D2" />
        {/* Natural Green Leaf arcing across skyline base */}
        <path
          d="M12 43C20 34 34 30 54 27C47 38 35 46 18 46C15.5 46 13.5 44.8 12 43Z"
          fill="#16A36A"
        />
        <path
          d="M15 43.5C25 39 38 35 50 30"
          stroke="#FFFFFF"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>

      {!collapsed && (
        <div className="leading-tight">
          <div className={`font-extrabold ${layout === 'stacked' ? 'text-xl' : 'text-lg'} tracking-tight ${titleColor}`}>
            Civic<span className="text-[#16A36A]">Connect</span>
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
