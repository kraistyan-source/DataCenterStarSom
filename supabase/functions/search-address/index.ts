import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';

const input = z.object({ query: z.string().trim().min(3).max(200) }).strict();
const gateway = 'https://connector-gateway.lovable.dev/google_maps';
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Método não permitido.' }, 405);
  const authorization = req.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return json({ error: 'Entre na sua conta para buscar endereços.' }, 401);
  const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!);
  const { data, error } = await client.auth.getUser(authorization.slice(7));
  if (error || !data.user) return json({ error: 'Entre na sua conta para buscar endereços.' }, 401);
  try {
    const parsed = input.safeParse(await req.json());
    if (!parsed.success) return json({ error: 'Digite um endereço entre 3 e 200 caracteres.' }, 400);
    const apiKey = Deno.env.get('GOOGLE_MAPS_API_KEY');
    const lovableKey = Deno.env.get('LOVABLE_API_KEY');
    if (!apiKey || !lovableKey) return json({ error: 'A conexão com Google Maps não está configurada.' }, 503);
    const params = new URLSearchParams({ address: parsed.data.query, language: 'pt-BR', region: 'br', components: 'country:BR', bounds: '-26.9,-50.5|-25.8,-48.3' });
    const response = await fetch(`${gateway}/maps/api/geocode/json?${params}`, {
      headers: { Authorization: `Bearer ${lovableKey}`, 'X-Connection-Api-Key': apiKey },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      const details = await response.text();
      console.error(`Google Maps [${response.status}]: ${details}`);
      let message = 'Google Maps não conseguiu realizar a busca.';
      if (response.status === 403) {
        let reason: string | undefined;
        try { reason = JSON.parse(details)?.error?.details?.find((item: { reason?: string }) => item.reason)?.reason; } catch { /* retain generic denial */ }
        message = reason === 'API_KEY_HTTP_REFERRER_BLOCKED'
          ? 'A chave de servidor do Google Maps está restrita a sites. Ajuste a restrição dessa chave para servidor no Google Cloud.'
          : reason === 'API_KEY_SERVICE_BLOCKED'
          ? 'Habilite a Geocoding API nas permissões da chave de servidor do Google Maps.'
          : 'Google Maps recusou a busca. Verifique as permissões da conexão.';
      }
      return json({ error: message, status: response.status, details }, response.status);
    }
    const body = await response.json();
    if (body.status === 'ZERO_RESULTS') return json({ results: [] });
    if (body.status !== 'OK') {
      console.error('Google Maps geocoding status:', body.status, body.error_message);
      return json({ error: 'Google Maps não conseguiu realizar a busca.', status: body.status, details: body.error_message ?? '' }, 502);
    }
    const results = body.results.slice(0, 5).flatMap((result: any) => {
      const lat = result.geometry?.location?.lat;
      const lng = result.geometry?.location?.lng;
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return [];
      const city = result.address_components?.find((part: any) => part.types.includes('administrative_area_level_2'))?.long_name ?? '';
      return [{ id: result.place_id, address: result.formatted_address, city, lat, lng }];
    });
    return json({ results });
  } catch (err) {
    console.error('Address search failed:', err instanceof Error ? err.name : 'unknown');
    return json({ error: 'Não foi possível buscar agora. Verifique sua conexão e tente novamente.' }, 502);
  }
});
