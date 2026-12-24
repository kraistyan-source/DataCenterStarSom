export interface RoutePoint { lat: number; lng: number }
export interface RoadRoute {
  positions: [number, number][];
  distanceKm: number;
  durationMinutes: number;
}

function validPoint(point: RoutePoint): boolean {
  return Number.isFinite(point.lat) && Math.abs(point.lat) <= 90
    && Number.isFinite(point.lng) && Math.abs(point.lng) <= 180;
}

/** Use the same road provider as the existing distance calculations. */
export async function fetchRoadRoute(origin: RoutePoint, destination: RoutePoint, signal?: AbortSignal): Promise<RoadRoute> {
  if (!validPoint(origin) || !validPoint(destination)) throw new Error('Coordenadas inválidas para o trajeto.');
  const coordinates = `${origin.lng},${origin.lat};${destination.lng},${destination.lat}`;
  const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson`, { signal });
  if (!response.ok) throw new Error('Não foi possível consultar o trajeto. Verifique sua conexão.');
  const data = await response.json();
  const route = data.routes?.[0];
  if (data.code !== 'Ok' || !route) throw new Error('Não foi encontrado um trajeto por estrada até este local.');
  const points = route.geometry?.coordinates;
  if (!Array.isArray(points) || points.length < 2 || points.some(point =>
    !Array.isArray(point) || point.length < 2 || !validPoint({ lat: point[1], lng: point[0] })
  ) || !Number.isFinite(route.distance) || route.distance < 0 || !Number.isFinite(route.duration) || route.duration < 0) {
    throw new Error('O serviço não retornou um trajeto válido.');
  }
  return {
    positions: points.map(([lng, lat]) => [lat, lng]),
    distanceKm: route.distance / 1000,
    durationMinutes: route.duration / 60,
  };
}