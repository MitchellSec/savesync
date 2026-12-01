import { withStore, type Game, type StoredGame } from './db';

function toGame({ id, name, saveRoot, cover, catalogId, changedAt }: StoredGame): Game {
  return {
    id,
    name,
    saveRoot,
    ...(changedAt && { changedAt }),
    ...(cover && { cover }),
    ...(catalogId && { catalogId }),
  };
}

export async function listGames(): Promise<Game[]> {
  const games = await withStore('games', 'readonly', (s) => s.getAll() as IDBRequest<StoredGame[]>);
  return games.map(toGame).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export function newGame(name: string, cover?: Blob, catalogId?: string): StoredGame {
  const trimmed = name.trim();
  if (!trimmed || Array.from(trimmed).length > 100 || /\p{Cc}/u.test(trimmed)) {
    throw 'invalid-game-name';
  }
  return {
    id: crypto.randomUUID(),
    name: trimmed,
    saveRoot: null,
    ...(cover && { cover }),
    ...(catalogId && { catalogId }),
  };
}

export async function addGame(name: string, catalogId?: string, cover?: Blob): Promise<Game> {
  const game = newGame(name, cover, catalogId);
  await withStore('games', 'readwrite', (s) => s.add(game));
  return game;
}

export async function getStoredGame(id: string): Promise<StoredGame | undefined> {
  return withStore('games', 'readonly', (s) => s.get(id) as IDBRequest<StoredGame | undefined>);
}

export async function setGameCover(id: string, cover: Blob | null): Promise<Game> {
  const stored = await withStore('games', 'readwrite', (s) => {
    const request = s.get(id) as IDBRequest<StoredGame | undefined>;
    request.onsuccess = () => {
      const game = request.result;
      if (!game) return;
      if (cover) game.cover = cover;
      else delete game.cover;
      game.changedAt = Date.now();
      s.put(game);
    };
    return request;
  });
  if (!stored) throw 'game-not-found';
  return toGame({ ...stored, cover: cover ?? undefined, changedAt: Date.now() });
}
