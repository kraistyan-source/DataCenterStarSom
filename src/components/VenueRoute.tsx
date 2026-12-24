import { useEffect } from 'react';
import { Polyline, useMap } from 'react-leaflet';
import { Loader2, Route } from 'lucide-react';
import { useVenueRoute } from '@/hooks/use-venue-route';
import { useIsMobile } from '@/hooks/use-mobile';

export function VenueRouteLine() {
  const { data, homeBase, venue } = useVenueRoute();
  const map = useMap();
  const isMobile = useIsMobile();
  useEffect(() => {
    if (!data || !homeBase || !venue) return;
    map.fitBounds([...data.positions, [homeBase.lat, homeBase.lng], [venue.lat, venue.lng]], {
      paddingTopLeft: [35, 80],
      paddingBottomRight: isMobile ? [35, 240] : [420, 50],
      maxZoom: 15,
      animate: false,
    });
  }, [data, homeBase, venue, map, isMobile]);
  if (!data || !homeBase || !venue) return null;
  return <Polyline positions={data.positions}
    eventHandlers={{ add: event => { event.target.getElement()?.setAttribute('data-testid', 'venue-road-route'); } }}
    pathOptions={{ color: 'hsl(48 96% 53%)', weight: 5, opacity: 0.95, interactive: false }} />;
}

export function VenueRouteSummary() {
  const { data, homeBase, venue, isFetching, isError, error, refetch } = useVenueRoute();
  if (!venue) return null;
  return (
    <div className="px-4 py-3 border-b border-border text-xs" aria-label="Trajeto até o local">
      <div className="flex items-center gap-2 text-primary font-medium"><Route className="w-4 h-4 shrink-0" />Trajeto por estrada</div>
      {!homeBase ? (
        <p className="text-muted-foreground mt-1">Defina o ponto da sua empresa no mapa para mostrar o trajeto até este local.</p>
      ) : (
        <>
          <p className="text-muted-foreground mt-1 truncate">{homeBase.name} → {venue.name}</p>
          {isFetching && <p role="status" className="flex items-center gap-2 mt-2"><Loader2 className="w-3 h-3 animate-spin" />Buscando trajeto…</p>}
          {data && <p role="status" className="mt-2 text-foreground font-medium">{data.distanceKm.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km · aproximadamente {Math.max(1, Math.round(data.durationMinutes))} min de carro</p>}
          {isError && <div role="alert" className="mt-2 text-muted-foreground"><p>{error.message}</p><button onClick={() => refetch()} className="text-primary underline mt-1">Tentar novamente</button></div>}
          {data && <p className="text-[10px] text-muted-foreground mt-1">Estimativa sem trânsito em tempo real.</p>}
        </>
      )}
    </div>
  );
}