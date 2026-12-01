import { useEffect, useRef, useState } from 'react';
import { ChevronDown, FolderOpen, Search, X } from 'lucide-react';
import { searchCatalog, useCatalog, type CatalogGame } from '../lib/catalog';
import { GameArt } from './GameArt';
import { SavePathList } from './SavePathList';

const PAGE_SIZE = 24;

interface CatalogDiscoveryProps {
  onChoose: (game: CatalogGame) => void;
  disabled: boolean;
  /** Shown as its own page (the settings tab): always open, without the fold-away bar. */
  embedded?: boolean;
}

/** "Encontrar jogos e saves": browse the catalog and its save paths. */
export function CatalogDiscovery({ onChoose, disabled, embedded = false }: CatalogDiscoveryProps) {
  const [folded, setOpen] = useState(false);
  const open = embedded || folded;
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>();
  const [page, setPage] = useState(0);
  const { index, loading, error } = useCatalog(open);
  const detailsHeading = useRef<HTMLHeadingElement>(null);
  const summary = useRef<HTMLParagraphElement>(null);
  const lastCard = useRef<HTMLButtonElement | null>(null);

  const selected = index.games.find((g) => g.id === selectedId);
  const results = searchCatalog(query, index);
  const pageCount = Math.ceil(results.length / PAGE_SIZE);
  const start = page * PAGE_SIZE;
  const visible = results.slice(start, start + PAGE_SIZE);
  const platforms = [
    { label: 'Windows', locations: selected?.windows?.locations ?? [] },
    { label: 'Linux', locations: selected?.linux?.locations ?? [] },
  ].filter(({ locations }) => locations.length > 0);

  useEffect(() => {
    if (open && selectedId) detailsHeading.current?.focus();
  }, [open, selectedId]);

  function closeDetails() {
    setSelectedId(undefined);
    lastCard.current?.focus();
  }

  function goToPage(next: number) {
    setPage(next);
    setSelectedId(undefined);
    summary.current?.focus();
  }

  return (
    // Embedded, the page heading above already names the catalog, so the bar is left out.
    <section className="discovery" {...(embedded ? { 'aria-label': 'Catálogo de jogos' } : { 'aria-labelledby': 'discovery-heading' })}>
      {!embedded && (
        <div className="discovery-bar">
          <div className="section-icon">
            <Search size={21} aria-hidden="true" />
          </div>
          <div className="discovery-copy">
            <h2 id="discovery-heading">Encontrar jogos e saves</h2>
            <p>Pesquise um título e consulte os caminhos de saves disponíveis.</p>
          </div>
          <button
            className="secondary-button"
            type="button"
            aria-expanded={open}
            aria-controls="discovery-content"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? 'Fechar busca' : 'Abrir catálogo'}
            <ChevronDown size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      <div id="discovery-content" className="panel" hidden={!open}>
        <div className="settings-form catalog">
          <label htmlFor="catalog-search">Buscar no catálogo</label>
          <input
            id="catalog-search"
            type="search"
            placeholder="Ex.: Red Dead Redemption 2"
            autoComplete="off"
            value={query}
            onChange={(e) => {
              setQuery(e.currentTarget.value);
              setSelectedId(undefined);
              setPage(0);
            }}
          />
          {loading && <p role="status">Carregando o catálogo ampliado…</p>}
          {error && (
            <p role="alert">O catálogo ampliado está indisponível. Recarregue a página para tentar novamente.</p>
          )}
          {results.length === 0 && !loading && (
            <p role="status">Nenhum resultado. Você ainda pode cadastrar o jogo manualmente.</p>
          )}
          {results.length > 0 && (
            <p className="catalog-summary" ref={summary} tabIndex={-1} role="status">
              {start + 1}–{Math.min(start + PAGE_SIZE, results.length)} de {results.length}{' '}
              {results.length === 1 ? 'jogo' : 'jogos'}
            </p>
          )}

          {selected && (
            <section id="catalog-details" className="catalog-details" aria-labelledby="catalog-game-heading">
              <div className="panel-heading">
                <h3 id="catalog-game-heading" ref={detailsHeading} tabIndex={-1}>
                  {selected.name}
                </h3>
                <button className="icon-button" type="button" onClick={closeDetails} aria-label="Fechar detalhes">
                  <X size={17} aria-hidden="true" />
                </button>
              </div>
              <h4 className="catalog-paths-label">
                <FolderOpen size={17} aria-hidden="true" /> Pastas de saves
              </h4>
              {platforms.length ? (
                <dl className="catalog-paths">
                  {platforms.map(({ label, locations }) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>
                        <SavePathList locations={locations} />
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p>{selected.saveNote ?? 'Localização ainda não conferida. Você pode cadastrar esse jogo manualmente.'}</p>
              )}
              <div className="catalog-actions">
                <button className="primary-button" type="button" disabled={disabled} onClick={() => onChoose(selected)}>
                  Selecionar {selected.name}
                </button>
                <a href={selected.source} className="catalog-source" target="_blank" rel="noreferrer">
                  {platforms.length || selected.saveNote ? 'Consultar fonte' : 'Ver jogo na Steam'}
                </a>
              </div>
            </section>
          )}

          <ul className="game-grid catalog-grid" aria-label="Catálogo">
            {visible.map((game) => (
              <li key={game.id}>
                <button
                  className="game-card"
                  type="button"
                  aria-pressed={selectedId === game.id}
                  onClick={(e) => {
                    lastCard.current = e.currentTarget;
                    if (selectedId === game.id) detailsHeading.current?.focus();
                    else setSelectedId(game.id);
                  }}
                >
                  <GameArt catalogId={game.id} />
                  <span>{game.name}</span>
                </button>
              </li>
            ))}
          </ul>

          {pageCount > 1 && (
            <nav className="catalog-pagination" aria-label="Páginas do catálogo">
              <button className="secondary-button" type="button" disabled={page === 0} onClick={() => goToPage(page - 1)}>
                Anterior
              </button>
              <span>
                Página {page + 1} de {pageCount}
              </span>
              <button
                className="secondary-button"
                type="button"
                disabled={page + 1 >= pageCount}
                onClick={() => goToPage(page + 1)}
              >
                Próxima
              </button>
            </nav>
          )}
        </div>
      </div>
    </section>
  );
}
