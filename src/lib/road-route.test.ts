import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchRoadRoute } from './road-route';

const origin = { lat: -26.2505, lng: -49.3786 };
const destination = { lat: -26.2, lng: -49.4 };
afterEach(() => vi.unstubAllGlobals());

describe('trajeto da empresa até o local selecionado', () => {
  it('requests a driving route from the company and converts road geometry and units', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ code: 'Ok', routes: [{ distance: 12500, duration: 900, geometry: { coordinates: [[-49.3786, -26.2505], [-49.39, -26.23], [-49.4, -26.2]] } }] }) });
    vi.stubGlobal('fetch', fetchMock);
    const result = await fetchRoadRoute(origin, destination);
    expect(fetchMock.mock.calls[0][0]).toContain('/driving/-49.3786,-26.2505;-49.4,-26.2?overview=full&geometries=geojson');
    expect(result).toEqual({ distanceKm: 12.5, durationMinutes: 15, positions: [[-26.2505, -49.3786], [-26.23, -49.39], [-26.2, -49.4]] });
  });
  it('does not invent a straight line when no road route exists', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ code: 'NoRoute', routes: [] }) }));
    await expect(fetchRoadRoute(origin, destination)).rejects.toThrow('Não foi encontrado um trajeto por estrada');
  });
  it('rejects invalid geometry instead of drawing an incorrect route', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ code: 'Ok', routes: [{ distance: 10, duration: 5, geometry: { coordinates: [[-49, -26], [null, -26]] } }] }) }));
    await expect(fetchRoadRoute(origin, destination)).rejects.toThrow('trajeto válido');
  });
  it('passes cancellation through when the selected destination changes', async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn().mockRejectedValue(new DOMException('Aborted', 'AbortError'));
    vi.stubGlobal('fetch', fetchMock);
    controller.abort();
    await expect(fetchRoadRoute(origin, destination, controller.signal)).rejects.toThrow('Aborted');
    expect(fetchMock.mock.calls[0][1].signal).toBe(controller.signal);
  });
});