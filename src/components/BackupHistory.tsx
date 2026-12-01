import { useEffect, useState } from 'react';
import { Download, RotateCcw, Trash } from 'lucide-react';
import type { BackupMeta, Game, StoredGame } from '../lib/db';
import { withStore } from '../lib/db';
import { backupErrorMessage, downloadBackup, listBackups, updateBackup, type BackupAction } from '../lib/backups';
import { findCatalogId, useCatalog } from '../lib/catalog';
import { SavePathList } from './SavePathList';

const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${decimal.format(bytes / 1024)} KB`;
  return `${decimal.format(bytes / (1024 * 1024))} MB`;
}

/** Step-by-step restore instructions shown after a download. */
function RestoreGuide({ backup, game }: { backup: BackupMeta; game?: Game }) {
  const { index, loading } = useCatalog(true);
  const catalogId = game?.catalogId ?? findCatalogId(backup.gameName, index);
  const locations = index.games.find((g) => g.id === catalogId)?.windows?.locations;
  const isZip = !backup.fileName || /\.zip$/i.test(backup.fileName);

  return (
    <section className="catalog-details" aria-label="Como restaurar o save">
      <h3>Como restaurar · {backup.gameName}</h3>
      <ol className="restore-steps">
        <li>Feche o jogo e guarde uma cópia dos saves atuais.</li>
        <li>
          {isZip
            ? 'Extraia o ZIP em uma pasta separada. Confira as subpastas antes de mover os arquivos.'
            : 'Copie o arquivo baixado para a pasta de saves do jogo, mantendo o nome original.'}
        </li>
        {isZip && <li>Copie os arquivos extraídos para a pasta de saves do jogo, mantendo a estrutura de subpastas.</li>}
      </ol>
      {game?.saveRoot && (
        <p>
          Pasta registrada neste navegador: <code>{game.saveRoot}</code>
        </p>
      )}
      {locations?.length ? (
        <>
          <p>Caminhos sugeridos no Windows</p>
          <SavePathList locations={locations} />
        </>
      ) : (
        <p>
          {loading
            ? 'Buscando caminhos no catálogo…'
            : 'Consulte o caminho da sua instalação e use a pasta onde o jogo grava os saves.'}
        </p>
      )}
    </section>
  );
}

type HistoryState = { loading: true } | { loading: false; error: string } | { loading: false; backups: BackupMeta[] };

interface BackupHistoryProps {
  /** Limit the list to one game. */
  gameId?: string;
  revision: number;
  /** Only allow downloads (the game's "Restauração" tab). */
  restoreOnly?: boolean;
  onExportLibrary?: () => void;
  onChanged?: () => void;
}

export function BackupHistory({ onExportLibrary, gameId, revision, restoreOnly = false, onChanged }: BackupHistoryProps) {
  const [state, setState] = useState<HistoryState>({ loading: true });
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<string>();
  const [showTrash, setShowTrash] = useState(false);
  const [query, setQuery] = useState('');
  const [confirmPurgeId, setConfirmPurgeId] = useState<string>();
  const [feedback, setFeedback] = useState<{ error: boolean; message: string }>();
  const [restore, setRestore] = useState<{ backup: BackupMeta; game?: Game }>();

  useEffect(() => {
    let active = true;
    listBackups()
      .then((all) => {
        if (active) setState({ loading: false, backups: gameId ? all.filter((b) => b.gameId === gameId) : all });
      })
      .catch((error) => {
        if (active) setState({ loading: false, error: backupErrorMessage(error) });
      });
    return () => {
      active = false;
    };
  }, [reloadKey, gameId, revision]);

  async function download(backup: BackupMeta) {
    setBusyId(backup.id);
    setFeedback(undefined);
    setRestore(undefined);
    try {
      if (await downloadBackup(backup.id)) {
        setFeedback({ error: false, message: 'O arquivo foi verificado e o download foi solicitado.' });
        setRestore({ backup });
        const game = await withStore('games', 'readonly', (s) => s.get(backup.gameId) as IDBRequest<StoredGame | undefined>).catch(
          () => undefined,
        );
        if (game) setRestore({ backup, game });
      }
    } catch (error) {
      setFeedback({ error: true, message: backupErrorMessage(error) });
    } finally {
      setBusyId(undefined);
    }
  }

  async function change(id: string, action: BackupAction) {
    setBusyId(id);
    setFeedback(undefined);
    setRestore(undefined);
    try {
      await updateBackup(id, action);
      setState((s) =>
        s.loading || 'error' in s
          ? s
          : {
              loading: false,
              backups:
                action === 'purge'
                  ? s.backups.filter((b) => b.id !== id)
                  : s.backups.map((b) => (b.id === id ? { ...b, trashed: action === 'trash' } : b)),
            },
      );
      setConfirmPurgeId(undefined);
      onChanged?.();
      setFeedback({
        error: false,
        message:
          action === 'trash'
            ? 'Backup movido para a lixeira.'
            : action === 'recover'
              ? 'Backup recuperado no histórico.'
              : 'Backup excluído definitivamente.',
      });
    } catch (error) {
      setFeedback({ error: true, message: backupErrorMessage(error) });
    } finally {
      setBusyId(undefined);
    }
  }

  if (state.loading) {
    return (
      <p className="panel" role="status">
        Carregando backups…
      </p>
    );
  }
  if ('error' in state) {
    return (
      <section className="panel">
        <p role="alert">{state.error}</p>
        <button
          className="secondary-button mt-3"
          type="button"
          onClick={() => {
            setState({ loading: true });
            setReloadKey((k) => k + 1);
          }}
        >
          Tentar novamente
        </button>
      </section>
    );
  }

  const { backups } = state;
  const activeCount = backups.filter((b) => !b.trashed).length;
  const storedTotal = backups.reduce((sum, b) => sum + b.storedSize, 0);
  const needle = query.trim().toLocaleLowerCase('pt-BR');
  const shown = backups.filter(
    (b) => !!b.trashed === showTrash && `${b.gameName} ${b.fileName ?? ''}`.toLocaleLowerCase('pt-BR').includes(needle),
  );
  const switchView = (trash: boolean) => {
    setShowTrash(trash);
    setConfirmPurgeId(undefined);
    setFeedback(undefined);
    setRestore(undefined);
  };

  return (
    <section className="panel">
      <h2>{restoreOnly ? 'Escolha uma cópia para restaurar' : gameId ? 'Histórico deste jogo' : 'Guardado neste navegador'}</h2>
      <p>{formatBytes(storedTotal)} armazenados, incluindo a lixeira.</p>

      {!gameId && (
        <div className="history-transfer">
          <p>
            {backups.length ? (
              <>
                Último backup em{' '}
                <time dateTime={new Date(backups[0].createdAt).toISOString()}>{dateTime.format(backups[0].createdAt)}</time>.
              </>
            ) : (
              'Você ainda não criou um backup neste navegador.'
            )}
          </p>
          {onExportLibrary && (
            <button className="secondary-button" type="button" onClick={onExportLibrary}>
              Exportar biblioteca
            </button>
          )}
        </div>
      )}

      <div className="form-controls backup-filter">
        {!restoreOnly && (
          <>
            <button className="secondary-button" type="button" aria-pressed={!showTrash} disabled={!!busyId} onClick={() => switchView(false)}>
              Ativos ({activeCount})
            </button>
            <button className="secondary-button" type="button" aria-pressed={showTrash} disabled={!!busyId} onClick={() => switchView(true)}>
              Lixeira ({backups.length - activeCount})
            </button>
          </>
        )}
        <input
          type="search"
          aria-label="Buscar backups"
          placeholder="Buscar backups"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {feedback && (
        <p className="backup-feedback" role={feedback.error ? 'alert' : 'status'}>
          {feedback.message}
        </p>
      )}
      {restore && <RestoreGuide key={restore.backup.id} backup={restore.backup} game={restore.game} />}
      {shown.length === 0 && (
        <p>{needle ? 'Nenhum backup corresponde à busca.' : showTrash ? 'A lixeira está vazia.' : 'Nenhum backup ativo.'}</p>
      )}

      <ul className="discovery-results" aria-label={showTrash ? 'Backups na lixeira' : 'Backups ativos'}>
        {shown.map((backup) => (
          <li key={backup.id}>
            <div>
              <strong>{backup.gameName}</strong>
              <p>
                {dateTime.format(backup.createdAt)} · {backup.fileCount} {backup.fileCount === 1 ? 'arquivo' : 'arquivos'}
              </p>
              {backup.fileName && <p>{backup.fileName}</p>}
              <p>
                {formatBytes(backup.size)} originais · {formatBytes(backup.storedSize)} armazenados
              </p>
            </div>
            <div className="backup-row-actions">
              {showTrash ? (
                <>
                  <button className="secondary-button" type="button" disabled={!!busyId} onClick={() => void change(backup.id, 'recover')}>
                    <RotateCcw size={16} aria-hidden="true" /> Recuperar da lixeira
                  </button>
                  {confirmPurgeId === backup.id ? (
                    <>
                      <button className="secondary-button" type="button" disabled={!!busyId} onClick={() => void change(backup.id, 'purge')}>
                        Confirmar exclusão definitiva
                      </button>
                      <button className="secondary-button" type="button" onClick={() => setConfirmPurgeId(undefined)}>
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <button className="secondary-button" type="button" disabled={!!busyId} onClick={() => setConfirmPurgeId(backup.id)}>
                      Excluir definitivamente
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button className="secondary-button" type="button" disabled={!!busyId} onClick={() => void download(backup)}>
                    <Download size={17} aria-hidden="true" />
                    {backup.fileName && !/\.zip$/i.test(backup.fileName) ? 'Baixar arquivo' : 'Baixar ZIP'}
                  </button>
                  {!restoreOnly && (
                    <button className="secondary-button" type="button" disabled={!!busyId} onClick={() => void change(backup.id, 'trash')}>
                      <Trash size={16} aria-hidden="true" /> Mover para a lixeira
                    </button>
                  )}
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
