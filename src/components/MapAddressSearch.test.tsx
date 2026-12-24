import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import MapAddressSearch from './MapAddressSearch';
const { searchAddress } = vi.hoisted(() => ({ searchAddress: vi.fn() }));
vi.mock('@/lib/address-search', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/address-search')>(), searchAddress }));
describe('aba de endereços', () => {
  it('searches only on submit, lets users select results and register the chosen point', async () => {
    const result = { id: 'test', address: 'Rua de teste, São Bento do Sul', city: 'São Bento do Sul', lat: -26.25, lng: -49.38 };
    searchAddress.mockResolvedValue([result]);
    const onSelect = vi.fn();
    render(<QueryClientProvider client={new QueryClient()}><MapAddressSearch selected={null} shifted={false} onSelect={onSelect} onAdd={vi.fn()} onClear={vi.fn()} /></QueryClientProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    fireEvent.change(screen.getByLabelText('Rua, número e cidade'), { target: { value: 'Rua de teste' } });
    expect(searchAddress).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Pesquisar endereço' }));
    await waitFor(() => expect(screen.getByRole('button', { name: result.address })).toBeVisible());
    fireEvent.click(screen.getByRole('button', { name: result.address }));
    expect(onSelect).toHaveBeenCalledWith(result);
  });
});
