import { useEffect, useState } from 'react';
import {
  BUILTIN_CATALOG,
  POPULAR_IDS,
  SAVE_OVERRIDES,
  SEARCH_ALIASES,
  type CatalogGame,
} from '../data/builtin-catalog';

export type { CatalogGame } from '../data/builtin-catalog';

export interface CatalogIndex {
  games: CatalogGame[];
  idsByTitle: Map<string, string>;
  searchTermsById: Map<string, string>;
}

interface GalleryEntry {
  appId: number;
  name: string;
}

interface WindowsSaveEntry {
  source?: string;
  locations?: { hint: string }[];
  note?: string;
}

/** Normalizes a title for exact matching. */
function titleKey(title: string): string {
  return title
    .replace(/[™®©]/g, '')
    .normalize('NFKC')
    .replace(/[‘’]/g, "'")
    .trim()
    .toLocaleLowerCase('pt-BR');
}

/** Normalizes text for word search: no accents, no punctuation. */
function searchKey(text: string): string {
  return text
    .replace(/[™®©]/g, '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function buildIndex(games: CatalogGame[]): CatalogIndex {
  return {
    games,
    idsByTitle: new Map(games.map((g) => [titleKey(g.name), g.id])),
    searchTermsById: new Map(games.map((g) => [g.id, searchKey(`${g.name} ${SEARCH_ALIASES[g.id] ?? ''}`)])),
  };
}

const builtinIndex = buildIndex(BUILTIN_CATALOG);
let extendedIndex: CatalogIndex | undefined;
let extendedLoading: Promise<CatalogIndex> | undefined;

function loadExtendedCatalog(): Promise<CatalogIndex> {
  extendedLoading ??= Promise.all([import('../data/gallery.json'), import('../data/windows-saves.json')])
    .then(([{ default: gallery }, { default: windowsSaves }]) => {
      const saves = windowsSaves as Record<string, WindowsSaveEntry>;
      const steamGames = (gallery as GalleryEntry[])
        .filter(({ name }) => !builtinIndex.idsByTitle.has(titleKey(name)))
        .map(({ appId, name }): CatalogGame => {
          const id = `steam-${appId}`;
          const override = SAVE_OVERRIDES[id];
          const known = saves[appId];
          const locations = override ? [{ hint: override.hint }] : known?.locations;
          return {
            id,
            name,
            source: override?.source ?? known?.source ?? `https://store.steampowered.com/app/${appId}/`,
            ...(locations?.length && { windows: { locations } }),
            ...(!locations?.length && known?.note && { saveNote: known.note }),
          };
        });
      const collator = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });
      extendedIndex = buildIndex([...BUILTIN_CATALOG, ...steamGames].sort((a, b) => collator.compare(a.name, b.name)));
      return extendedIndex;
    })
    .catch((error) => {
      extendedLoading = undefined;
      throw error;
    });
  return extendedLoading;
}

/** Returns the catalog index; when `enabled`, loads the extended Steam catalog in the background. */
export function useCatalog(enabled: boolean) {
  const [index, setIndex] = useState<CatalogIndex>(() => extendedIndex ?? builtinIndex);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    loadExtendedCatalog()
      .then((loaded) => {
        if (active) {
          setIndex(loaded);
          setError(false);
        }
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [enabled]);

  return { index, loading: enabled && index === builtinIndex && !error, error };
}

export function findCatalogId(title: string, index: CatalogIndex = builtinIndex): string | undefined {
  return index.idsByTitle.get(titleKey(title));
}

export function searchCatalog(query: string, index: CatalogIndex): CatalogGame[] {
  const words = searchKey(query).split(' ').filter(Boolean);
  if (!words.length) return index.games;
  return index.games.filter(({ id }) => words.every((w) => index.searchTermsById.get(id)?.includes(w)));
}

/** Cover suggestions for the registration form: popular titles, or the best 8 matches. */
export function suggestCovers(query: string, index: CatalogIndex): CatalogGame[] {
  if (!query.trim()) {
    return POPULAR_IDS.flatMap((id) => {
      const game = index.games.find((g) => g.id === id);
      return game ? [game] : [];
    });
  }
  if (!searchKey(query)) return [];
  const exactId = findCatalogId(query, index);
  return searchCatalog(query, index)
    .sort(
      (a, b) =>
        Number(b.id === exactId) - Number(a.id === exactId) ||
        Number(!!b.windows?.locations.length) - Number(!!a.windows?.locations.length),
    )
    .slice(0, 8);
}
