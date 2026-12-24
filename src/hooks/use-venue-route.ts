import { useQuery } from '@tanstack/react-query';
import { useApp } from '@/contexts/AppContext';
import { fetchRoadRoute } from '@/lib/road-route';

export function useVenueRoute() {
  const { venues, selectedVenueId, homeBase } = useApp();
  const venue = venues.find(item => item.id === selectedVenueId);
  const query = useQuery({
    queryKey: ['venue-road-route', homeBase?.lat, homeBase?.lng, venue?.id, venue?.lat, venue?.lng],
    queryFn: ({ signal }) => fetchRoadRoute(homeBase!, venue!, signal),
    enabled: Boolean(homeBase && venue),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  return { ...query, venue, homeBase };
}