import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addressQuery, searchAddress } from './address-search';
const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke } } }));
beforeEach(() => invoke.mockReset());
describe('busca de endereços', () => {
  it('rejects short and excessive queries before requesting paid searches', () => {
    expect(addressQuery.safeParse('ab').success).toBe(false);
    expect(addressQuery.safeParse('x'.repeat(201)).success).toBe(false);
    expect(addressQuery.parse('  São Bento do Sul  ')).toBe('São Bento do Sul');
  });
  it('passes the address to the authenticated app function and preserves coordinates', async () => {
    const result = { id: 'address-test', address: 'Endereço de teste', city: 'São Bento do Sul', lat: -26.25, lng: -49.38 };
    invoke.mockResolvedValue({ data: { results: [result] }, error: null });
    expect(await searchAddress('São Bento do Sul')).toEqual([result]);
    expect(invoke).toHaveBeenCalledWith('search-address', { body: { query: 'São Bento do Sul' } });
  });
  it('returns no results without inventing an address', async () => {
    invoke.mockResolvedValue({ data: { results: [] }, error: null });
    expect(await searchAddress('Endereço inexistente')).toEqual([]);
  });
  it('rejects coordinates that cannot be displayed on a geographic map', async () => {
    invoke.mockResolvedValue({ data: { results: [{ id: 'bad', address: 'Inválido', city: '', lat: 200, lng: 0 }] }, error: null });
    await expect(searchAddress('Endereço inválido')).rejects.toThrow();
  });
});
