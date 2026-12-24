import { useState, useMemo } from 'react';
import { Clock } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import type { Venue } from '@/lib/db';
import { distanceKm } from '@/lib/distance';
import GoogleVenueMap from '@/components/GoogleVenueMap';
import MapAddressSearch from '@/components/MapAddressSearch';
import AddVenueDialog from '@/components/AddVenueDialog';
import type { AddressResult } from '@/lib/address-search';

interface EventMapProps {
  onMapClick: (lat: number, lng: number) => void;
}

export default function EventMap({ onMapClick }: EventMapProps) {
  const { venues, events, photos, selectedVenueId, setSelectedVenueId, filters, setFilters, presentationMode, presentationCity, homeBase, roadDistances } = useApp();
  const [searchResult, setSearchResult] = useState<AddressResult | null>(null);
  const [addingSearchResult, setAddingSearchResult] = useState(false);

  // Compute venue IDs from the last N activity (photos or events, whichever is most recent per venue)
  const lastNEventVenueIds = useMemo(() => {
    if (!filters.lastNEvents) return null;
    // Collect most recent activity timestamp per venue from photos and events
    const venueLatest: Record<string, number> = {};
    for (const p of photos) {
      const t = new Date(p.createdAt).getTime();
      if (!venueLatest[p.venueId] || t > venueLatest[p.venueId]) {
        venueLatest[p.venueId] = t;
      }
    }
    for (const e of events) {
      const t = new Date(e.date || e.createdAt).getTime();
      if (!venueLatest[e.venueId] || t > venueLatest[e.venueId]) {
        venueLatest[e.venueId] = t;
      }
    }
    const sorted = Object.entries(venueLatest).sort((a, b) => b[1] - a[1]);
    const topN = sorted.slice(0, filters.lastNEvents).map(([id]) => id);
    return new Set(topN);
  }, [events, photos, filters.lastNEvents]);

  const filteredVenues = venues.filter(v => {
    if (presentationMode && presentationCity && v.city !== presentationCity) return false;
    if (lastNEventVenueIds && !lastNEventVenueIds.has(v.id)) return false;
    if (filters.city && v.city !== filters.city) return false;
    if (filters.venueType && v.venueType !== filters.venueType) return false;
    if (filters.search) {
      const s = filters.search.toLowerCase();
      if (!v.name.toLowerCase().includes(s) && !v.city.toLowerCase().includes(s)) return false;
    }
    return true;
  });

  const getDistanceText = (venue: Venue): string | null => {
    if (!homeBase) return null;
    const km = roadDistances[venue.id];
    if (km !== undefined) {
      return km < 1 ? `${Math.round(km * 1000)}m` : `${km.toFixed(1)}km`;
    }
    // Fallback to straight-line while loading
    const straight = distanceKm(homeBase.lat, homeBase.lng, venue.lat, venue.lng);
    return `~${straight.toFixed(1)}km`;
  };

  return (
    <div className="relative w-full h-full">
      <GoogleVenueMap venues={filteredVenues} onMapClick={onMapClick} searchResult={searchResult} distanceText={getDistanceText} />
      <MapAddressSearch selected={searchResult} onClear={() => setSearchResult(null)} shifted={Boolean(selectedVenueId)}
        onSelect={result => { setSelectedVenueId(null); setSearchResult(result); }}
        onAdd={() => setAddingSearchResult(true)} />
      {addingSearchResult && searchResult && <AddVenueDialog lat={searchResult.lat} lng={searchResult.lng}
        initialAddress={searchResult.address} initialCity={searchResult.city}
        onClose={() => { setAddingSearchResult(false); setSearchResult(null); }} />}

      {/* Floating filter button */}
      <button
        onClick={() => setFilters({ lastNEvents: filters.lastNEvents === 5 ? null : 5 })}
        className={`absolute bottom-4 left-4 z-[1000] flex items-center gap-1.5 px-3 py-2 text-[10px] uppercase tracking-widest border transition-colors shadow-lg ${
          filters.lastNEvents === 5
            ? 'bg-primary text-primary-foreground border-primary'
            : 'bg-card/90 text-muted-foreground border-border hover:text-foreground hover:border-primary backdrop-blur-sm'
        }`}
      >
        <Clock className="w-3.5 h-3.5" />
        Últimos 5 eventos
      </button>
    </div>
  );
}
