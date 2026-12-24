import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { z } from 'zod';

export const addressQuery = z.string().trim().min(3, 'Digite pelo menos 3 caracteres.').max(200, 'Use até 200 caracteres.');
export const addressResult = z.object({ id: z.string(), address: z.string(), city: z.string(), lat: z.number().finite().min(-90).max(90), lng: z.number().finite().min(-180).max(180) });
export interface AddressResult { id: string; address: string; city: string; lat: number; lng: number }
export async function searchAddress(query: string): Promise<AddressResult[]> {
  const { data, error } = await supabase.functions.invoke('search-address', { body: { query: addressQuery.parse(query) } });
  if (error) {
    let message = 'Não foi possível buscar o endereço. Tente novamente.';
    if (error instanceof FunctionsHttpError) {
      try { const body = await error.context.json(); if (typeof body.error === 'string') message = body.error; } catch { /* generic message */ }
    }
    throw new Error(message);
  }
  return z.object({ results: z.array(addressResult).max(5) }).parse(data).results as AddressResult[];
}
