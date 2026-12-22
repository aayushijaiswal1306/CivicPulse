import { useRef, useState } from 'react';
import { MoveHorizontal, Columns2, SlidersHorizontal } from 'lucide-react';

interface BeforeAfterSliderProps {
  beforeUrl?: string;
  afterUrl?: string;
  title?: string;
}

export function BeforeAfterSlider({ beforeUrl, afterUrl, title }: BeforeAfterSliderProps) {
  const [position, setPosition] = useState(50);
  const [mode, setMode] = useState<'slider' | 'side-by-side'>('slider');
  const containerRef = useRef<HTMLDivElement>(null);

  if (!beforeUrl && !afterUrl) {
    return null;
  }

  const updateFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(98, Math.max(2, Math.round(pct))));
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-[#172B4D] text-base sm:text-lg">
            Before &amp; After Resolution Comparison
          </h2>
          {title && <p className="text-xs text-slate-500 mt-0.5">{title}</p>}
        </div>

        {beforeUrl && afterUrl && (
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode('slider')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'slider' ? 'bg-[#0B2545] text-white' : 'text-slate-600 hover:text-[#172B4D]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Interactive Slider
            </button>
            <button
              type="button"
              onClick={() => setMode('side-by-side')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'side-by-side' ? 'bg-[#0B2545] text-white' : 'text-slate-600 hover:text-[#172B4D]'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" /> Side by Side
            </button>
          </div>
        )}
      </div>

      {mode === 'slider' && beforeUrl && afterUrl ? (
        <div className="space-y-3">
          <div
            ref={containerRef}
            onMouseMove={(e) => {
              if (e.buttons === 1) updateFromClientX(e.clientX);
            }}
            onClick={(e) => updateFromClientX(e.clientX)}
            onTouchMove={(e) => {
              if (e.touches[0]) updateFromClientX(e.touches[0].clientX);
            }}
            className="relative w-full h-64 sm:h-80 md:h-96 rounded-xl overflow-hidden select-none cursor-ew-resize border border-slate-200 bg-slate-900"
          >
            {/* After image (full base layer) */}
            <img
              src={afterUrl}
              alt="After repair"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />
            <span className="absolute top-3 right-3 z-10 px-3 py-1 rounded-full bg-[#16A36A] text-white text-xs font-bold shadow-md">
              After
            </span>

            {/* Before image (clipped by slider position) */}
            <div
              className="absolute inset-y-0 left-0 overflow-hidden"
              style={{ width: `${position}%` }}
            >
              <img
                src={beforeUrl}
                alt="Before repair"
                className="h-full max-w-none object-cover pointer-events-none"
                style={{
                  width: containerRef.current ? `${containerRef.current.offsetWidth}px` : '100%'
                }}
              />
            </div>
            <span className="absolute top-3 left-3 z-10 px-3 py-1 rounded-full bg-[#0B2545] text-white text-xs font-bold shadow-md">
              Before
            </span>

            {/* Draggable Center Divider */}
            <div
              className="absolute inset-y-0 z-20 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.45)]"
              style={{ left: `${position}%` }}
            >
              <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white text-[#0B2545] shadow-lg border-2 border-[#1769D2] flex items-center justify-center">
                <MoveHorizontal className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-500">Before</span>
            <input
              type="range"
              min={2}
              max={98}
              value={position}
              onChange={(e) => setPosition(Number(e.target.value))}
              aria-label="Before and after comparison slider"
              className="flex-1 accent-[#1769D2] cursor-pointer"
            />
            <span className="text-xs font-semibold text-[#16A36A]">After</span>
          </div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
            <div className="px-3 py-2 bg-[#0B2545] text-white text-xs font-bold flex items-center justify-between">
              <span>Before (Citizen Report)</span>
            </div>
            {beforeUrl ? (
              <img src={beforeUrl} alt="Before repair" className="w-full h-56 object-cover" />
            ) : (
              <div className="h-56 flex items-center justify-center text-xs text-slate-400">
                No before photo uploaded
              </div>
            )}
          </div>

          <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
            <div className="px-3 py-2 bg-[#16A36A] text-white text-xs font-bold flex items-center justify-between">
              <span>After (Field Resolution)</span>
            </div>
            {afterUrl ? (
              <img src={afterUrl} alt="After repair" className="w-full h-56 object-cover" />
            ) : (
              <div className="h-56 flex items-center justify-center text-xs text-slate-400">
                Awaiting after-repair photograph
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
