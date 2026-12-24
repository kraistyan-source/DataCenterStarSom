let pending: Promise<void> | undefined;
export function loadGoogleMap(): Promise<void> {
  if (window.google?.maps?.Map) return Promise.resolve();
  if (pending) return pending;
  pending = new Promise((resolve, reject) => {
    const key = import.meta.env['VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY'];
    if (!key) { reject(new Error('Conecte Google Maps para carregar o mapa.')); return; }
    (window as unknown as Record<string, unknown>)['initEventPortfolioMap'] = () => resolve();
    (window as unknown as Record<string, unknown>)['gm_authFailure'] = () => reject(new Error('Google Maps recusou a conexão deste site.'));
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?${new URLSearchParams({ key, loading: 'async', callback: 'initEventPortfolioMap', channel: import.meta.env['VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID'] ?? '', language: 'pt-BR', region: 'BR' })}`;
    script.async = true;
    script.onerror = () => reject(new Error('Não foi possível carregar Google Maps. Verifique sua conexão.'));
    document.head.appendChild(script);
  });
  return pending;
}
