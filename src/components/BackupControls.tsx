import { useRef, useState, type ChangeEvent } from 'react';
import { Archive, FolderOpen, Zap } from 'lucide-react';
import type { Game } from '../lib/db';
import { backupErrorMessage, backupFromDirectory, backupFromFiles, createNativeBackup } from '../lib/backups';

const supportsFolderInput = 'webkitdirectory' in HTMLInputElement.prototype;

interface BackupControlsProps {
  game: Game;
  /** Linked folder handle; enables the one-click "Backup rápido". */
  directory?: FileSystemDirectoryHandle;
  onViewHistory?: () => void;
  onCreated: () => void;
}

export function BackupControls({ game, directory, onViewHistory, onCreated }: BackupControlsProps) {
  const filesInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; message: string }>();

  async function createBackup(files?: File[], fromFolder = false, folder?: FileSystemDirectoryHandle) {
    setBusy(true);
    setFeedback(undefined);
    try {
      const backup = folder
        ? await backupFromDirectory(game, folder)
        : files
          ? await backupFromFiles(game, files, fromFolder)
          : await createNativeBackup(game.id);
      onCreated();
      setFeedback({
        error: false,
        message:
          `Backup criado com ${backup.fileCount} ${backup.fileCount === 1 ? 'arquivo' : 'arquivos'}.` +
          (backup.retentionPending ? ' Não foi possível mover as cópias antigas para a lixeira.' : ''),
      });
    } catch (error) {
      setFeedback({ error: true, message: backupErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  function onFilesPicked(event: ChangeEvent<HTMLInputElement>, fromFolder = false) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = '';
    if (files.length) void createBackup(files, fromFolder);
  }

  return (
    <div className="backup-controls">
      <input type="file" ref={filesInput} multiple hidden onChange={(e) => onFilesPicked(e)} />
      {supportsFolderInput && (
        <input type="file" ref={folderInput} webkitdirectory="" multiple hidden onChange={(e) => onFilesPicked(e, true)} />
      )}
      {directory && (
        <button className="primary-button" type="button" disabled={busy} onClick={() => void createBackup(undefined, false, directory)}>
          <Zap size={17} aria-hidden="true" />
          {busy ? 'Criando backup…' : 'Backup rápido'}
        </button>
      )}
      <button
        className={directory ? 'secondary-button' : 'primary-button'}
        type="button"
        disabled={busy}
        onClick={() => filesInput.current?.click()}
      >
        <Archive size={17} aria-hidden="true" />
        {busy && !directory ? 'Criando backup…' : 'Selecionar arquivos para backup'}
      </button>
      {supportsFolderInput && (
        <button className="secondary-button" type="button" disabled={busy} onClick={() => folderInput.current?.click()}>
          <FolderOpen size={17} aria-hidden="true" /> Selecionar pasta
        </button>
      )}
      <p className="basis-full">
        {supportsFolderInput
          ? 'Pastas e seleções com vários arquivos viram ZIP. Um arquivo individual mantém o formato.'
          : 'Um arquivo individual mantém o formato. Se quiser enviar uma pasta, selecione um ZIP dela.'}
      </p>
      {feedback && <p role={feedback.error ? 'alert' : 'status'}>{feedback.message}</p>}
      {feedback && !feedback.error && onViewHistory && (
        <button className="secondary-button" type="button" onClick={onViewHistory}>
          Ver histórico
        </button>
      )}
    </div>
  );
}
