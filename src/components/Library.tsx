import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { FileArchive, FolderOpen, Plus, X } from 'lucide-react';
import type { BackupMeta, Game } from '../lib/db';
import { addGame, listGames, setGameCover } from '../lib/games';
import { backupErrorMessage, listBackups, registerGameWithBackup } from '../lib/backups';
import { findCatalogId, suggestCovers, useCatalog, type CatalogGame } from '../lib/catalog';
import { storageErrorMessage } from '../lib/preferences';
import { BackupBarcode } from './BackupBarcode';
import { SaveSuggestions } from './SaveSuggestions';
import { CatalogSearch } from './CatalogSearch';
import { EmptyLibraryHero } from './EmptyLibraryHero';

/** The grid shows at least this many tiles (games, the add tile, then empty slots). */
const EMPTY_SLOTS = 12;
import { CatalogSavePaths, type DetectedFolder } from './CatalogSavePaths';
import { CoverPicker } from './CoverPicker';
import { GameArt } from './GameArt';
import { GamePage } from './GamePage';

const shortDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' });
const supportsFolderInput = 'webkitdirectory' in HTMLInputElement.prototype;

type LibraryState = { state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; games: Game[] };

interface LibraryProps {
  selectedId?: string;
  onSelect: (id: string) => void;
  onClose: () => void;
  revision: number;
  onBackupChanged: () => void;
  /** Last successful cloud sync; copies made before it are already in the cloud. */
  syncedAt?: number;
  /** A game picked in the settings catalog: opens the registration form filled with it. */
  catalogRequest?: CatalogGame;
  onCatalogRequestHandled?: () => void;
}

function sortByName(games: Game[]): Game[] {
  return games.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export function Library({
  selectedId,
  onSelect,
  onClose,
  revision,
  onBackupChanged,
  syncedAt,
  catalogRequest,
  onCatalogRequestHandled,
}: LibraryProps) {
  const folderInput = useRef<HTMLInputElement>(null);
  const zipInput = useRef<HTMLInputElement>(null);
  const [library, setLibrary] = useState<LibraryState>({ state: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);
  const [registering, setRegistering] = useState(false);
  const [backups, setBackups] = useState<BackupMeta[]>();
  const [name, setName] = useState('');
  const [chosenCatalogId, setChosenCatalogId] = useState<string>();
  /** Own game: the player sets name and cover, nothing comes from the catalog. */
  const [custom, setCustom] = useState(false);
  const [cover, setCover] = useState<Blob>();
  const [coverBusy, setCoverBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; message: string }>();

  // Load the extended catalog when registering, or when some game still needs a catalog cover.
  // A Steam-catalog game's save paths live only in the extended catalog, so its page loads it too.
  const needsCatalog =
    library.state === 'ready' &&
    library.games.some(
      (g) => (!g.cover && !g.catalogId && !findCatalogId(g.name)) || (g.id === selectedId && g.catalogId?.startsWith('steam-')),
    );
  const { index, loading: catalogLoading, error: catalogError } = useCatalog(registering || needsCatalog);
  const matchedId = findCatalogId(name, index);
  const suggestions = registering ? suggestCovers(name, index) : [];
  const catalogGame = custom
    ? undefined
    : index.games.find((g) => g.id === (chosenCatalogId ?? matchedId)) ??
    (name.trim() && suggestions.length === 1 ? suggestions[0] : undefined);
  const busy = saving || coverBusy;

  useEffect(() => {
    let active = true;
    listGames()
      .then((games) => {
        if (active) setLibrary({ state: 'ready', games });
      })
      .catch((error) => {
        if (active) setLibrary({ state: 'error', message: storageErrorMessage(error) });
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    let active = true;
    listBackups()
      .then((list) => {
        if (active) setBackups(list);
      })
      .catch(() => {
        if (active) setBackups(undefined);
      });
    return () => {
      active = false;
    };
  }, [revision]);

  /** Registers a game; with a detected folder it also creates the first backup. */
  async function register(
    fromCatalog?: CatalogGame,
    folder?: DetectedFolder | { path?: undefined; files: File[]; archive?: boolean },
  ) {
    const gameName = fromCatalog?.name ?? name.trim();
    if (library.state !== 'ready' || !gameName || saving || coverBusy) return;
    setSaving(true);
    setFeedback(undefined);
    try {
      const catalogId = custom
        ? undefined
        : (fromCatalog?.id ?? chosenCatalogId ?? matchedId ?? (folder?.path ? catalogGame?.id : undefined));
      const withBackup =
        folder &&
        (await registerGameWithBackup(gameName, folder.files, {
          cover,
          catalogId,
          selectedFolder: folder.path,
          archive: 'archive' in folder && folder.archive,
        }));
      const game = withBackup ? withBackup.game : await addGame(gameName, catalogId, cover);
      setLibrary((s) => (s.state === 'ready' ? { state: 'ready', games: sortByName([...s.games, game]) } : s));
      if (withBackup) onBackupChanged();
      onSelect(game.id);
      setName('');
      setChosenCatalogId(undefined);
      setCover(undefined);
      setCustom(false);
      setRegistering(false);
      setFeedback({
        error: false,
        message: withBackup
          ? `Jogo cadastrado e backup criado: ${withBackup.backup.fileName}.`
          : 'Jogo cadastrado neste navegador. A pasta de saves está pendente.',
      });
    } catch (error) {
      setFeedback({
        error: true,
        message: folder && error !== 'invalid-game-name' ? backupErrorMessage(error) : storageErrorMessage(error),
      });
    } finally {
      setSaving(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (supportsFolderInput) folderInput.current?.click();
    else void register();
  }

  async function changeCover(gameId: string, next: Blob | null) {
    const updated = await setGameCover(gameId, next);
    setLibrary((s) => (s.state === 'ready' ? { ...s, games: s.games.map((g) => (g.id === gameId ? updated : g)) } : s));
  }

  function setSaveRoot(gameId: string, saveRoot: string) {
    setLibrary((s) => (s.state === 'ready' ? { ...s, games: s.games.map((g) => (g.id === gameId ? { ...g, saveRoot } : g)) } : s));
  }

  /** Prefills the registration form with a catalog game. */
  function chooseFromCatalog(game: CatalogGame) {
    if (saving || coverBusy) return;
    setName(game.name);
    setChosenCatalogId(game.id);
    setCustom(false);
    setCover(undefined);
    setFeedback(undefined);
    setRegistering(true);
    window.requestAnimationFrame(() => document.getElementById('game-name')?.focus());
  }

  function startRegistering() {
    setFeedback(undefined);
    setRegistering(true);
  }

  useEffect(() => {
    if (!catalogRequest || library.state !== 'ready') return;
    chooseFromCatalog(catalogRequest);
    onCatalogRequestHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalogRequest, library.state]);

  if (library.state === 'loading') {
    return (
      <p className="panel" role="status">
        Carregando jogos…
      </p>
    );
  }
  if (library.state === 'error') {
    return (
      <section className="panel">
        <h2>Biblioteca indisponível</h2>
        <p role="alert">{library.message}</p>
        <button
          className="secondary-button mt-4"
          onClick={() => {
            setLibrary({ state: 'loading' });
            setReloadKey((k) => k + 1);
          }}
        >
          Tentar novamente
        </button>
      </section>
    );
  }

  const selected = library.games.find((g) => g.id === selectedId);
  if (selected) {
    return (
      <>
        {feedback && (
          <p className="library-feedback" role={feedback.error ? 'alert' : 'status'}>
            {feedback.message}
          </p>
        )}
        <GamePage
          key={selected.id}
          game={selected}
          catalogId={selected.catalogId ?? findCatalogId(selected.name, index)}
          saveLocations={index.games.find((g) => g.id === (selected.catalogId ?? findCatalogId(selected.name, index)))?.windows?.locations}
          revision={revision}
          onBack={() => {
            setFeedback(undefined);
            onClose();
          }}
          onBackupChanged={onBackupChanged}
          onCoverChanged={(next) => changeCover(selected.id, next)}
          onFolderLinked={(folder) => setSaveRoot(selected.id, folder)}
          backups={backups?.filter((b) => b.gameId === selected.id)}
          syncedAt={syncedAt}
        />
      </>
    );
  }

  const backupStats = new Map<string, { count: number; latest: number }>();
  for (const backup of backups ?? []) {
    if (backup.trashed) continue;
    const current = backupStats.get(backup.gameId);
    backupStats.set(backup.gameId, {
      count: (current?.count ?? 0) + 1,
      latest: Math.max(current?.latest ?? 0, backup.createdAt),
    });
  }

  return (
    <>
      <div className="library-toolbar">
        <CatalogSearch onChoose={chooseFromCatalog} disabled={busy} />
        {library.games.length > 0 && (
          <div className="library-toolbar-end">
            <p>
              {library.games.length} {library.games.length === 1 ? 'jogo' : 'jogos'}
            </p>
            <button className="secondary-button" type="button" onClick={startRegistering}>
              <Plus size={17} aria-hidden="true" /> Cadastrar jogo
            </button>
          </div>
        )}
      </div>

      {registering && (
        <section className="panel register-panel" aria-labelledby="register-heading">
          <div className="panel-heading">
            <h2 id="register-heading">{custom ? 'Cadastrar jogo próprio' : 'Cadastrar jogo'}</h2>
            <button
              className="icon-button"
              aria-label="Fechar cadastro"
              type="button"
              disabled={busy}
              onClick={() => {
                setRegistering(false);
                setCustom(false);
                setCover(undefined);
                setFeedback(undefined);
              }}
            >
              <X size={19} aria-hidden="true" />
            </button>
          </div>
          <form className="settings-form" onSubmit={submit}>
            <label htmlFor="game-name">Nome do jogo</label>
            <input
              id="game-name"
              value={name}
              required
              maxLength={100}
              disabled={saving}
              autoFocus
              autoComplete="off"
              onChange={(e) => {
                setName(e.currentTarget.value);
                setChosenCatalogId(undefined);
              }}
            />

            {custom ? (
              <section className="registration-custom" aria-labelledby="registration-custom-cover">
                <h3 id="registration-custom-cover">Capa</h3>
                <p>Escolha uma imagem do seu computador (JPG, PNG ou WebP). Sem capa, o jogo aparece com um ícone.</p>
                <CoverPicker cover={cover} disabled={saving} onChange={(next) => setCover(next ?? undefined)} onBusy={setCoverBusy} />
                <button type="button" className="secondary-button mt-4" disabled={busy} onClick={() => setCustom(false)}>
                  Voltar para as capas do catálogo
                </button>
              </section>
            ) : (
            <section className="registration-catalog" aria-labelledby="registration-covers">
              <h3 id="registration-covers">{name.trim() ? 'Capas do catálogo' : 'Capas populares'}</h3>
              {suggestions.length > 0 && (
                <ul className="game-grid registration-cover-grid" aria-labelledby="registration-covers">
                  {suggestions.map((game) => (
                    <li key={game.id}>
                      <button
                        className="game-card"
                        type="button"
                        disabled={busy}
                        aria-pressed={!cover && (chosenCatalogId ?? matchedId) === game.id}
                        onClick={() => chooseFromCatalog(game)}
                      >
                        <GameArt catalogId={game.id} />
                        <span>{game.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {catalogLoading && <p role="status">Carregando mais capas…</p>}
              {catalogError && <p role="status">As capas do catálogo ampliado estão indisponíveis.</p>}
              {!suggestions.length && !catalogLoading && !catalogError && (
                <p>Nenhuma capa encontrada. Você pode adicionar uma imagem própria.</p>
              )}
              <button
                type="button"
                className="secondary-button mt-4"
                disabled={busy}
                onClick={() => {
                  setCustom(true);
                  setChosenCatalogId(undefined);
                }}
              >
                Meu jogo não está no catálogo: cadastrar com nome e capa próprios
              </button>
            </section>
            )}

            {catalogGame && (
              <SaveSuggestions key={catalogGame.id}>
                <CatalogSavePaths
                  game={catalogGame}
                  disabled={busy}
                  onUseFolder={(folder) => void register(undefined, folder)}
                />
              </SaveSuggestions>
            )}

            <p>
              {supportsFolderInput
                ? 'Escolha a subpasta que contém os saves. O SaveSync guarda uma cópia em ZIP. Se você já tem um ZIP dos saves, use "Já tenho um ZIP".'
                : 'Cadastre o jogo e selecione o save ou um ZIP na ficha dele.'}
            </p>
            {!custom && (
              <CoverPicker cover={cover} disabled={saving} onChange={(next) => setCover(next ?? undefined)} onBusy={setCoverBusy} />
            )}

            {supportsFolderInput && (
              <input
                type="file"
                ref={folderInput}
                webkitdirectory=""
                multiple
                hidden
                onChange={(e) => {
                  const files = Array.from(e.currentTarget.files ?? []);
                  e.currentTarget.value = '';
                  if (files.length) void register(undefined, { files });
                  else setFeedback({ error: true, message: 'A pasta está vazia ou indisponível. Escolha a subpasta de saves.' });
                }}
              />
            )}

            <input
              type="file"
              ref={zipInput}
              accept=".zip,application/zip,application/x-zip-compressed"
              hidden
              onChange={(e) => {
                const files = Array.from(e.currentTarget.files ?? []);
                e.currentTarget.value = '';
                if (files.length) void register(undefined, { files, archive: true });
              }}
            />

            <div className="form-controls">
              <button className="primary-button" type="submit" disabled={!name.trim() || busy}>
                <FolderOpen size={17} aria-hidden="true" />
                {saving ? 'Salvando…' : supportsFolderInput ? 'Selecionar pasta e criar ZIP' : 'Cadastrar jogo'}
              </button>
              <button type="button" className="secondary-button" disabled={!name.trim() || busy} onClick={() => zipInput.current?.click()}>
                <FileArchive size={17} aria-hidden="true" />
                Já tenho um ZIP
              </button>
              {supportsFolderInput && (
                <button type="button" className="secondary-button" disabled={!name.trim() || busy} onClick={() => void register()}>
                  Cadastrar sem pasta
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      {feedback && (
        <p className="library-feedback" role={feedback.error ? 'alert' : 'status'}>
          {feedback.message}
        </p>
      )}

      {!registering && library.games.length === 0 && <EmptyLibraryHero onRegister={startRegistering} />}

      {library.games.length > 0 && (
        <ul className="game-grid" aria-label="Jogos cadastrados">
          {library.games.map((game, i) => {
            const stats = backupStats.get(game.id);
            return (
              <li key={game.id} style={{ '--i': Math.min(i, 12) } as CSSProperties}>
                <button
                  className="game-card"
                  type="button"
                  aria-label={game.name}
                  aria-describedby={backups ? `game-status-${game.id}` : undefined}
                  onClick={() => {
                    setFeedback(undefined);
                    onSelect(game.id);
                  }}
                >
                  <GameArt catalogId={game.catalogId ?? findCatalogId(game.name, index)} cover={game.cover} />
                  <span>{game.name}</span>
                  {backups && <BackupBarcode backups={backups.filter((b) => b.gameId === game.id)} syncedAt={syncedAt} />}
                  {backups && (
                    <span className="game-backup-indicator" data-ready={!!stats} id={`game-status-${game.id}`}>
                      {stats
                        ? `${stats.count} ${stats.count === 1 ? 'backup' : 'backups'} · ${shortDate.format(stats.latest)}`
                        : 'Sem backup'}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
          {/* The library keeps room for more: an add tile, then empty slots that fade out. */}
          <li className="game-slot-add">
            <button type="button" onClick={startRegistering} disabled={registering}>
              <span className="game-slot-art">
                <span className="game-slot-plus" aria-hidden="true">
                  <Plus size={22} />
                </span>
                Cadastrar jogo
              </span>
            </button>
          </li>
          {Array.from({ length: Math.max(0, EMPTY_SLOTS - library.games.length - 1) }, (_, i) => (
            <li key={`slot-${i}`} className="game-slot" aria-hidden="true" style={{ '--slot': i } as CSSProperties}>
              <span className="game-slot-art" />
              <span className="game-slot-line" />
              <span className="game-slot-ticks" />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
