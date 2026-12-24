import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useVenueRoute } from '@/hooks/use-venue-route';
import { useIsMobile } from '@/hooks/use-mobile';
import { loadGoogleMap } from '@/lib/google-map-loader';
import { VENUE_TYPE_COLORS, type Venue } from '@/lib/db';
import type { AddressResult } from '@/lib/address-search';
import OfflineVenueMap from '@/components/OfflineVenueMap';

export default function GoogleVenueMap({ venues, onMapClick, searchResult, distanceText }: {
  venues: Venue[]; onMapClick: (lat: number, lng: number) => void;
  searchResult: AddressResult | null; distanceText: (venue: Venue) => string | null;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [error, setError] = useState('');
  const [offline, setOffline] = useState(!navigator.onLine);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    window.addEventListener('online', update); window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
  const app = useApp();
  const latest = useRef({ app, onMapClick });
  latest.current = { app, onMapClick };
  const { data: route, venue: routeVenue, homeBase } = useVenueRoute();
  const isMobile = useIsMobile();
  useEffect(() => {
    if (offline) return;
    let cancelled = false;
    let instance: google.maps.Map | undefined;
    loadGoogleMap().then(() => {
      if (cancelled || !container.current) return;
      instance = new google.maps.Map(container.current, {
        center: { lat: -26.2505, lng: -49.3786 }, zoom: 10,
        mapTypeId: 'roadmap', clickableIcons: false, gestureHandling: 'greedy',
        fullscreenControl: false, streetViewControl: false,
        mapTypeControl: true, mapTypeControlOptions: { position: google.maps.ControlPosition.TOP_LEFT },
        zoomControl: true, zoomControlOptions: { position: google.maps.ControlPosition.LEFT_TOP },
        styles: [{ featureType: 'poi', stylers: [{ visibility: 'off' }] }],
      });
      instance.addListener('click', (event: google.maps.MapMouseEvent) => {
        if (!event.latLng) return;
        const { app: current, onMapClick: click } = latest.current;
        if (current.settingHomeBase) {
          current.setHomeBase({ lat: event.latLng.lat(), lng: event.latLng.lng(), name: 'Minha Empresa' });
          current.setSettingHomeBase(false);
        } else if (current.addingMarker) click(event.latLng.lat(), event.latLng.lng());
        else current.setSelectedVenueId(null);
      });
      setMap(instance);
    }).catch(err => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; if (instance) google.maps.event.clearInstanceListeners(instance); };
  }, [offline]);

  useEffect(() => {
    if (!map) return;
    map.setOptions({ draggableCursor: app.addingMarker || app.settingHomeBase ? 'crosshair' : undefined });
  }, [map, app.addingMarker, app.settingHomeBase]);

  useEffect(() => {
    if (!map) return;
    const markers = venues.map(venue => {
      const selected = venue.id === app.selectedVenueId;
      const color = `hsl(${VENUE_TYPE_COLORS[venue.venueType] ?? VENUE_TYPE_COLORS.Outro})`;
      const marker = new google.maps.Marker({ map, position: { lat: venue.lat, lng: venue.lng }, title: venue.name,
        icon: { path: google.maps.SymbolPath.CIRCLE, fillColor: color, fillOpacity: 1, strokeColor: selected ? '#ffffff' : color, strokeWeight: selected ? 3 : 2, scale: selected ? 10 : 7, labelOrigin: new google.maps.Point(0, -3) },
        zIndex: selected ? 10 : 1,
      });
      marker.addListener('click', () => latest.current.app.setSelectedVenueId(venue.id));
      return { marker, venue };
    });
    const updateLabels = () => markers.forEach(({ marker, venue }) => {
      const distance = distanceText(venue);
      marker.setLabel((map.getZoom() ?? 10) >= 11 ? { text: `${venue.name}${distance ? ` · ${distance}` : ''}`, fontSize: '11px', fontWeight: '600', color: '#242424', className: 'google-venue-label' } : null);
    });
    updateLabels();
    const listener = map.addListener('zoom_changed', updateLabels);
    return () => { listener.remove(); markers.forEach(({ marker }) => { google.maps.event.clearInstanceListeners(marker); marker.setMap(null); }); };
  }, [map, venues, app.selectedVenueId, distanceText]);

  useEffect(() => {
    if (!map || !app.homeBase) return;
    const marker = new google.maps.Marker({ map, position: app.homeBase, title: app.homeBase.name,
      icon: { path: 'M -9,-9 L 9,-9 L 9,9 L -9,9 Z', fillColor: '#facc15', fillOpacity: 1, strokeColor: '#ffffff', strokeWeight: 3, labelOrigin: new google.maps.Point(0, -20) },
      label: { text: `🏠 ${app.homeBase.name}`, fontSize: '11px', color: '#242424', className: 'google-venue-label' },
    });
    return () => marker.setMap(null);
  }, [map, app.homeBase]);

  useEffect(() => {
    if (!map || !route || !routeVenue || !homeBase) return;
    const path = route.positions.map(([lat, lng]) => ({ lat, lng }));
    const line = new google.maps.Polyline({ map, path, strokeColor: '#facc15', strokeWeight: 5, strokeOpacity: 0.95, clickable: false });
    const bounds = new google.maps.LatLngBounds();
    path.forEach(point => bounds.extend(point));
    bounds.extend(homeBase); bounds.extend({ lat: routeVenue.lat, lng: routeVenue.lng });
    map.fitBounds(bounds, isMobile ? { top: 60, bottom: 240, left: 30, right: 30 } : { top: 60, bottom: 70, left: 30, right: 420 });
    const listener = google.maps.event.addListenerOnce(map, 'idle', () => { if ((map.getZoom() ?? 0) > 15) map.setZoom(15); });
    return () => { listener.remove(); line.setMap(null); };
  }, [map, route, routeVenue, homeBase, isMobile]);

  useEffect(() => {
    if (!map || !searchResult) return;
    const marker = new google.maps.Marker({ map, position: searchResult, title: searchResult.address });
    map.panTo(searchResult); map.setZoom(16);
    return () => marker.setMap(null);
  }, [map, searchResult]);

  useEffect(() => {
    if (!map || !app.presentationMode || !app.presentationCity) return;
    const bounds = new google.maps.LatLngBounds();
    venues.forEach(venue => bounds.extend({ lat: venue.lat, lng: venue.lng }));
    if (!bounds.isEmpty()) map.fitBounds(bounds, 60);
  }, [map, app.presentationMode, app.presentationCity, venues]);

  if (offline || error) return <><OfflineVenueMap onMapClick={onMapClick} />{error && <div role="alert" className="absolute top-20 left-4 right-4 bg-card border border-border p-3 text-xs z-10">{error} O mapa anterior continua disponível.</div>}</>;
  return <><div ref={container} className="w-full h-full" aria-label="Mapa dos locais no Google Maps" />
    {error && <div role="alert" className="absolute top-20 left-4 right-4 bg-card border border-border p-4 text-sm z-10">{error}</div>}
  </>;
}
