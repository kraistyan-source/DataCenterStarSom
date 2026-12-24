import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Search, X, MapPin, Loader2 } from 'lucide-react';
import { addressQuery, searchAddress, type AddressResult } from '@/lib/address-search';

export default function MapAddressSearch({ onSelect, selected, onAdd, onClear, shifted }: {
  onSelect: (result: AddressResult) => void;
  selected: AddressResult | null;
  onAdd: () => void;
  onClear: () => void;
  shifted: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [validation, setValidation] = useState('');
  const search = useMutation({ mutationFn: searchAddress, retry: false });
  return (
    <div className={`absolute bottom-9 z-[1000] ${shifted ? 'right-4 md:right-[416px]' : 'right-4'} max-w-[calc(100%_-_2rem)]`}>
      {open && <section aria-label="Busca de endereços" className="mb-2 w-80 max-w-full rounded-xl bg-card border border-border shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border"><h2 className="text-xs font-semibold">Buscar endereço</h2><button aria-label="Fechar busca" onClick={() => setOpen(false)} className="text-muted-foreground"><X className="w-4 h-4" /></button></div>
        <form onSubmit={event => {
          event.preventDefault();
          const result = addressQuery.safeParse(query);
          if (!result.success) { setValidation(result.error.issues[0].message); return; }
          setValidation(''); onClear(); search.mutate(result.data);
        }} className="p-3 space-y-2">
          <label htmlFor="map-address" className="text-[10px] text-muted-foreground">Rua, número e cidade</label>
          <input id="map-address" value={query} onChange={e => { setQuery(e.target.value); setValidation(''); search.reset(); onClear(); }} placeholder="Ex.: Rua Barão do Rio Branco, São Bento do Sul" maxLength={200} className="w-full text-xs rounded-md bg-muted border border-border px-3 py-2.5 focus:outline-none focus:border-primary" />
          <button disabled={search.isPending} className="w-full rounded-md flex justify-center items-center gap-2 py-2 bg-primary text-primary-foreground text-xs font-medium disabled:opacity-60">{search.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}Pesquisar endereço</button>
          <p className="text-[10px] text-muted-foreground">Busca no Brasil, com preferência pelo Norte de SC. Requer internet.</p>
          {validation && <p role="alert" className="text-xs text-destructive">{validation}</p>}
          {search.isError && <p role="alert" className="text-xs text-destructive">{search.error.message}</p>}
          {search.isSuccess && search.data.length === 0 && <p role="status" className="text-xs text-muted-foreground">Nenhum endereço encontrado. Inclua a cidade e tente novamente.</p>}
        </form>
        {search.isSuccess && <ul className="max-h-48 overflow-y-auto">{search.data.map(result => <li key={result.id}><button onClick={() => onSelect(result)} className={`w-full text-left px-3 py-3 text-xs border-t border-border hover:bg-muted flex gap-2 ${selected?.id === result.id ? 'text-primary' : ''}`}><MapPin className="w-4 h-4 shrink-0" />{result.address}</button></li>)}</ul>}
        {selected && <div className="p-3 border-t border-border"><p className="text-xs mb-2">Endereço selecionado no mapa.</p><button onClick={onAdd} className="w-full text-xs py-2 rounded-md border border-primary text-primary">Cadastrar local neste endereço</button></div>}
        <div className="px-3 py-2 text-[10px] text-muted-foreground border-t border-border">Resultados do Google Maps</div>
      </section>}
      <button aria-expanded={open} onClick={() => setOpen(value => !value)} className="ml-auto flex items-center gap-2 px-4 py-3 rounded-lg bg-card text-foreground border border-border shadow-lg text-xs font-medium"><Search className="w-4 h-4 text-primary" />Buscar</button>
    </div>
  );
}
