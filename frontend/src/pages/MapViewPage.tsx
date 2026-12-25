import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { MapPin, Calendar, ArrowRight } from 'lucide-react';
import { apiFetch, resolveFileUrl } from '../api/client';
import type { ComplaintStatus, ComplaintView } from '../types';
import { StatusBadge } from '../components/StatusBadge';

function getMarkerColor(status: ComplaintStatus): { hex: string; group: 'pending' | 'in_progress' | 'resolved' } {
  if (status === 'IN_PROGRESS') return { hex: '#F2A900', group: 'in_progress' }; // Orange
  if (status === 'AWAITING_VERIFICATION' || status === 'CLOSED') return { hex: '#16A36A', group: 'resolved' }; // Green
  return { hex: '#E5484D', group: 'pending' }; // Red (SUBMITTED, UNDER_REVIEW, ASSIGNED, REOPENED)
}

function createColoredIcon(hex: string) {
  return L.divIcon({
    className: 'custom-map-pin',
    html: `<div style="width:18px;height:18px;border-radius:9999px;background:${hex};border:3px solid #ffffff;box-shadow:0 2px 6px rgba(11,37,69,0.4);"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -10]
  });
}

export function MapViewPage() {
  const [filter, setFilter] = useState<'all' | 'pending' | 'in_progress' | 'resolved'>('all');

  const { data: complaints = [], isLoading } = useQuery({
    queryKey: ['complaints-map'],
    queryFn: () => apiFetch<ComplaintView[]>('/complaints')
  });

  const filtered = complaints.filter((c) => {
    if (filter === 'all') return true;
    return getMarkerColor(c.status).group === filter;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172B4D]">Interactive Complaint Map</h1>
          <p className="text-sm text-slate-500">Click any marker to inspect photo evidence, status, and ward details.</p>
        </div>

        {/* Legend & Filter */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'all', label: 'All', dot: '#0B2545' },
            { key: 'pending', label: 'Pending', dot: '#E5484D' },
            { key: 'in_progress', label: 'In Progress', dot: '#F2A900' },
            { key: 'resolved', label: 'Resolved', dot: '#16A36A' }
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => setFilter(item.key as typeof filter)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors min-h-[40px] ${
                filter === item.key
                  ? 'bg-[#0B2545] text-white border-[#0B2545]'
                  : 'bg-white text-[#172B4D] border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.dot }} />
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="h-[520px] flex items-center justify-center text-sm text-slate-400">
            Loading complaint map...
          </div>
        ) : (
          <div className="h-[520px] sm:h-[600px] w-full">
            <MapContainer center={[12.9716, 77.5946]} zoom={12} className="h-full w-full z-0">
              <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {filtered.map((c) => {
                const { hex } = getMarkerColor(c.status);
                const thumb = resolveFileUrl(c.images[0]?.url);
                return (
                  <Marker
                    key={c.id}
                    position={[c.lat || 12.9716, c.lng || 77.5946]}
                    icon={createColoredIcon(hex)}
                  >
                    <Popup maxWidth={280}>
                      <div className="w-60 space-y-2 py-1">
                        {thumb && (
                          <img
                            src={thumb}
                            alt={c.title}
                            className="w-full h-28 object-cover rounded-lg border border-slate-200"
                          />
                        )}
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-[11px] font-bold text-[#1769D2]">{c.code}</span>
                          <StatusBadge status={c.status} />
                        </div>
                        <p className="font-bold text-sm text-[#172B4D] leading-snug">{c.title}</p>
                        <p className="text-xs text-slate-500 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 shrink-0" /> {c.address} • {c.area}
                        </p>
                        <p className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {new Date(c.createdAt).toLocaleDateString()}
                        </p>
                        <Link
                          to={`/complaints/${c.id}`}
                          className="mt-1 inline-flex items-center justify-center gap-1 w-full py-2 rounded-lg bg-[#1769D2] !text-white text-xs font-bold hover:bg-[#1458b3]"
                          style={{ color: '#ffffff' }}
                        >
                          View Details <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          </div>
        )}
      </div>

      {/* Brief Address Summary Below Map */}
      {!isLoading && filtered.length > 0 && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <h2 className="font-bold text-[#172B4D] text-base flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E5484D]" />
              Pending &amp; Active Complaint Locations
            </h2>
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {filtered
                .filter((c) => c.status !== 'CLOSED' && c.status !== 'AWAITING_VERIFICATION')
                .map((c) => (
                  <Link
                    key={c.id}
                    to={`/complaints/${c.id}`}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-100 bg-[#F5F8FC]/60 hover:border-[#1769D2]/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-[#172B4D] truncate">
                        <span className="font-mono text-[#1769D2] mr-1.5">{c.code}</span>
                        {c.title}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3 h-3 shrink-0 text-[#E5484D]" /> {c.address} ({c.area})
                      </p>
                    </div>
                    <StatusBadge status={c.status} />
                  </Link>
                ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <h2 className="font-bold text-[#172B4D] text-base flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#16A36A]" />
              Resolved &amp; Verified Locations
            </h2>
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {filtered
                .filter((c) => c.status === 'CLOSED' || c.status === 'AWAITING_VERIFICATION')
                .map((c) => (
                  <Link
                    key={c.id}
                    to={`/complaints/${c.id}`}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-100 bg-[#F5F8FC]/60 hover:border-[#16A36A]/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-[#172B4D] truncate">
                        <span className="font-mono text-[#1769D2] mr-1.5">{c.code}</span>
                        {c.title}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3 h-3 shrink-0 text-[#16A36A]" /> {c.address} ({c.area})
                      </p>
                    </div>
                    <StatusBadge status={c.status} />
                  </Link>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
