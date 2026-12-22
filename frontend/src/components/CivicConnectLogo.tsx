interface LogoProps {
  variant?: 'dark' | 'light';
  collapsed?: boolean;
  showTagline?: boolean;
}

export function CivicConnectLogo({
  variant = 'light',
  collapsed = false,
  showTagline = true
}: LogoProps) {
  const titleColor = variant === 'light' ? 'text-white' : 'text-[#0B2545]';
  const taglineColor = variant === 'light' ? 'text-slate-300' : 'text-slate-500';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0 shadow-sm">
        <svg
          width="28"
          height="28"
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Modern City Skyline */}
          <rect
            x="4"
            y="16"
            width="6"
            height="15"
            rx="1.2"
            fill={variant === 'light' ? '#FFFFFF' : '#0B2545'}
            opacity="0.9"
          />
          <rect
            x="12"
            y="9"
            width="7"
            height="22"
            rx="1.2"
            fill={variant === 'light' ? '#FFFFFF' : '#0B2545'}
          />
          <rect
            x="21"
            y="14"
            width="6"
            height="17"
            rx="1.2"
            fill={variant === 'light' ? '#CBD5E1' : '#1769D2'}
          />
          {/* Windows */}
          <rect x="14" y="13" width="1.5" height="2" rx="0.4" fill="#1769D2" />
          <rect x="16.5" y="13" width="1.5" height="2" rx="0.4" fill="#1769D2" />
          <rect x="14" y="17" width="1.5" height="2" rx="0.4" fill="#1769D2" />
          <rect x="16.5" y="17" width="1.5" height="2" rx="0.4" fill="#1769D2" />
          {/* Natural Green Leaf integrated into skyline */}
          <path
            d="M32 6C25.5 6 21 10.2 21 16.5C21 18.2 21.4 19.7 22.1 21C27.2 20.5 32 16.2 32 6Z"
            fill="#16A36A"
          />
          <path
            d="M22.2 20.8C24.5 17.5 27.5 13.5 30.5 9.2"
            stroke="#FFFFFF"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {!collapsed && (
        <div className="leading-tight">
          <div className={`font-extrabold text-lg tracking-tight ${titleColor}`}>
            Civic<span className="text-[#16A36A]">Connect</span>
          </div>
          {showTagline && (
            <div className={`text-[11px] font-medium tracking-wide ${taglineColor}`}>
              Cleaner City. Happier You.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
