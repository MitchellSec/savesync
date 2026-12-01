import { useEffect, useRef, useState } from 'react';
import { Archive, ArrowLeft, FolderOpen, RotateCcw, Settings2, type LucideIcon } from 'lucide-react';
import type { BackupMeta, Game } from '../lib/db';
import { backupErrorMessage, linkDirectory, loadLinkedDirectory, supportsDirectoryPicker } from '../lib/backups';
import { BackupControls } from './BackupControls';
import { BackupHistory } from './BackupHistory';
import { CoverPicker } from './CoverPicker';
import { BackupBarcode } from './BackupBarcode';
import { GameArt } from './GameArt';
import { RetentionControls } from './RetentionControls';
import { SaveSuggestions } from './SaveSuggestions';
import { SavePathList } from './SavePathList';

type Tab = 'backups' | 'restore' | 'settings';

const TABS: Record<Tab, { label: string; icon: LucideIcon }> = {
  backups: { label: 'Backups', icon: Archive },
  restore: { label: 'Restauração', icon: RotateCcw },
  settings: { label: 'Configurações', icon: Settings2 },
};

interface GamePageProps {
  game: Game;
  catalogId?: string;
  /** Where the catalog says this game keeps its saves on Windows, offered as suggestions. */
  saveLocations?: { hint: string }[];
  revision: number;
  onBack: () => void;
  onBackupChanged: () => void;
  onCoverChanged: (cover: Blob | null) => unknown;
  onFolderLinked: (folderName: string) => void;
  /** This game's copies, for the barcode under the title. */
  backups?: BackupMeta[];
  syncedAt?: number;
}

export function GamePage({ game, catalogId, saveLocations, revision, onBack, onBackupChanged, onCoverChanged, onFolderLinked, backups, syncedAt }: GamePageProps) {
  const [tab, setTab] = useState<Tab>('backups');
  const [directory, setDirectory] = useState<FileSystemDirectoryHandle>();
  const [linking, setLinking] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; text: string }>();
  const heading = useRef<HTMLHeadingElement>(null);
  const canLink = supportsDirectoryPicker();

  useEffect(() => {
    heading.current?.focus();
  }, []);

  useEffect(() => {
    if (!canLink) return;
    let active = true;
    loadLinkedDirectory(game.id)
      .then((dir) => {
        if (active) setDirectory(dir);
      })
      .catch((error) => {
        if (active) setFeedback({ error: true, text: backupErrorMessage(error) });
      });
    return () => {
      active = false;
    };
  }, [canLink, game.id]);

  async function link() {
    setLinking(true);
    setFeedback(undefined);
    try {
      const dir = await linkDirectory(game.id);
      if (dir) {
        setDirectory(dir);
        onFolderLinked(dir.name);
        setFeedback({ error: false, text: 'Pasta vinculada. O backup rápido já está disponível.' });
      }
    } catch (error) {
      setFeedback({ error: true, text: backupErrorMessage(error) });
    } finally {
      setLinking(false);
    }
  }

  return (
    <article className="game-page" aria-labelledby="game-page-heading">
      <button className="secondary-button" type="button" onClick={onBack}>
        <ArrowLeft size={17} aria-hidden="true" /> Voltar à biblioteca
      </button>

      <header className="panel game-page-header">
        <GameArt catalogId={catalogId} cover={game.cover} />
        <div>
          <h1 id="game-page-heading" ref={heading} tabIndex={-1}>
            {game.name}
          </h1>
          {backups && <BackupBarcode className="game-page-barcode" backups={backups} syncedAt={syncedAt} />}
          <p>
            {directory
              ? `Pasta vinculada: ${directory.name}`
              : game.saveRoot
                ? `Pasta do último cadastro: ${game.saveRoot}`
                : 'Pasta de saves pendente'}
          </p>
          {canLink && tab === 'backups' && !directory && (
            <button className="secondary-button mt-3" type="button" onClick={() => setTab('settings')}>
              Configurar backup rápido
            </button>
          )}
        </div>
      </header>

      <nav className="game-tabs" aria-label="Seções do jogo">
        {(Object.keys(TABS) as Tab[]).map((key) => {
          const { label, icon: Icon } = TABS[key];
          return (
            <button key={key} className="secondary-button" type="button" aria-pressed={tab === key} onClick={() => setTab(key)}>
              <Icon size={17} aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </nav>

      {tab === 'backups' && (
        <>
          <section className="panel" aria-label="Criar backup">
            <BackupControls game={game} directory={directory} onCreated={onBackupChanged} />
            {!!saveLocations?.length && (
              <SaveSuggestions>
                <section className="catalog-details" aria-label={`Pastas de saves de ${game.name}`}>
                  <h3 className="catalog-paths-label">
                    <FolderOpen size={17} aria-hidden="true" /> Saves no Windows · {game.name}
                  </h3>
                  <SavePathList locations={saveLocations} />
                </section>
              </SaveSuggestions>
            )}
          </section>
          <BackupHistory gameId={game.id} revision={revision} onChanged={onBackupChanged} />
        </>
      )}

      {tab === 'restore' && <BackupHistory gameId={game.id} revision={revision} restoreOnly />}

      {tab === 'settings' && (
        <section className="panel">
          <h2>Configurações do jogo</h2>
          <p>Vincule a subpasta de saves com acesso de leitura para criar novos backups em um clique.</p>
          {canLink ? (
            <button className="secondary-button mt-3" type="button" disabled={linking} onClick={() => void link()}>
              <FolderOpen size={17} aria-hidden="true" />
              {linking ? 'Aguardando seleção…' : directory ? 'Trocar pasta vinculada' : 'Vincular pasta de saves'}
            </button>
          ) : (
            <p>Neste navegador, use a seleção manual na aba Backups.</p>
          )}
          {feedback && <p role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
          <div className="game-cover-settings">
            <CoverPicker cover={game.cover} onChange={onCoverChanged} />
          </div>
          <RetentionControls gameId={game.id} />
        </section>
      )}
    </article>
  );
}
