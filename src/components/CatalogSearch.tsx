import { useId, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { searchCatalog, useCatalog, type CatalogGame } from '../lib/catalog';
import { GameArt } from './GameArt';

const MAX_RESULTS = 6;

interface CatalogSearchProps {
  onChoose: (game: CatalogGame) => void;
  disabled?: boolean;
}

/**
 * Catalog search at the top of the library: type a title, pick it from the list, and the
 * registration form opens filled in with that game. The extended catalog loads on first focus.
 */
export function CatalogSearch({ onChoose, disabled = false }: CatalogSearchProps) {
  const [query, setQuery] = useState('');
  const [wanted, setWanted] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const { index, loading } = useCatalog(wanted);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  const results = query.trim() ? searchCatalog(query, index).slice(0, MAX_RESULTS) : [];
  const showList = open && query.trim().length > 0;

  function choose(game: CatalogGame) {
    onChoose(game);
    setQuery('');
    setOpen(false);
    input.current?.blur();
  }

  return (
    <div className="catalog-search">
      <Search size={17} aria-hidden="true" className="catalog-search-icon" />
      <input
        ref={input}
        type="search"
        role="combobox"
        aria-label="Buscar no catálogo"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && results[active] ? `${listId}-${active}` : undefined}
        placeholder="Buscar no catálogo"
        autoComplete="off"
        disabled={disabled}
        value={query}
        onFocus={() => {
          setWanted(true);
          setOpen(true);
        }}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onChange={(e) => {
          setQuery(e.currentTarget.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && results.length) {
            e.preventDefault();
            setActive((a) => (a + 1) % results.length);
          } else if (e.key === 'ArrowUp' && results.length) {
            e.preventDefault();
            setActive((a) => (a - 1 + results.length) % results.length);
          } else if (e.key === 'Enter' && showList && results[active]) {
            e.preventDefault();
            choose(results[active]);
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
      />
      {showList && (
        <ul className="catalog-search-results" id={listId} role="listbox" aria-label="Jogos do catálogo">
          {results.map((game, i) => (
            <li
              key={game.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              // mousedown keeps the input from blurring before the choice lands.
              onMouseDown={(e) => {
                e.preventDefault();
                choose(game);
              }}
            >
              <GameArt catalogId={game.id} />
              <span>
                <strong>{game.name}</strong>
                <small>{game.windows?.locations.length ? 'Saves localizados no catálogo' : 'Cadastrar este jogo'}</small>
              </span>
            </li>
          ))}
          {!results.length && (
            <li className="catalog-search-empty" role="presentation">
              {loading ? 'Carregando o catálogo…' : 'Nenhum jogo encontrado. Você pode cadastrá-lo pelo nome.'}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
