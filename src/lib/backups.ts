import { zip, type Zippable } from 'fflate';
import { invoke } from './tauri';
import { newGame } from './games';
import { requestToPromise, withStore, withTransaction, type BackupMeta, type Game, type StoredBackup, type StoredGame } from './db';

/** Total size limit for one backup (64 MB). */
export const BACKUP_SIZE_LIMIT = 64 * 1024 * 1024;
const BACKUP_FILE_LIMIT = 512;
const BLOCKED_EXTENSIONS = /\.(exe|dll|com|msi|bat|cmd|ps1|sh|so|dylib|lnk|desktop|appimage)$/i;

export type BackupAction = 'trash' | 'recover' | 'purge';

function toMeta({ archive: _archive, checksum: _checksum, ...meta }: StoredBackup): BackupMeta {
  return meta;
}

export async function sha256(data: BufferSource): Promise<string> {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
}

function zipFiles(files: Zippable): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    zip(files, { level: 3 }, (error, data) => (error ? reject(error) : resolve(new Uint8Array(data))));
  });
}

/** Rejects names Windows can't store (reserved names, illegal characters, trailing dot/space). */
function isSafeName(name: string): boolean {
  return !(
    !name ||
    /[\\/:*?"<>|\p{Cc}]|[. ]$/u.test(name) ||
    /^(con|conin\$|conout\$|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(?:\.|$)/i.test(name)
  );
}

export function isAllowedFileName(name: string): boolean {
  return isSafeName(name) && !BLOCKED_EXTENSIONS.test(name);
}

function newestFirst(a: BackupMeta, b: BackupMeta): number {
  return b.createdAt - a.createdAt || b.id.localeCompare(a.id);
}

/**
 * Packs the selected files into a backup record. Several files (or a folder) become a ZIP;
 * a single loose file keeps its original format.
 */
async function buildBackup(
  game: Pick<Game, 'id' | 'name'>,
  files: File[],
  fromFolder: boolean,
  selectedFolder?: string,
  relativePaths?: string[],
): Promise<StoredBackup> {
  if (files.length === 0) throw 'backup-empty';
  const size = files.reduce((sum, f) => sum + f.size, 0);
  if (files.length > BACKUP_FILE_LIMIT || size > BACKUP_SIZE_LIMIT) throw 'backup-limit';

  const seen = new Set<string>();
  let rootFolder: string | undefined;
  const entries = files.map((file, i) => {
    const relative = relativePaths?.[i] ?? file.webkitRelativePath ?? '';
    if (selectedFolder && !relative.startsWith(selectedFolder + '/')) throw 'backup-unsafe-entry';
    const name = fromFolder
      ? selectedFolder
        ? relative.slice(selectedFolder.lastIndexOf('/') + 1)
        : relative
      : file.name;
    const parts = fromFolder ? name.split('/') : [name];
    const key = name.toLowerCase();
    if (!parts.every(isSafeName) || parts.length > 32 || parts.at(-1) !== file.name || seen.has(key) || !isAllowedFileName(file.name)) {
      throw 'backup-unsafe-entry';
    }
    if (fromFolder) {
      if (parts.length < 2 || (rootFolder && rootFolder !== parts[0])) throw 'backup-unsafe-entry';
      rootFolder = parts[0];
    }
    seen.add(key);
    return { file, name };
  });

  const zipped = fromFolder || files.length > 1;
  const id = crypto.randomUUID();
  let data: ArrayBuffer;
  if (zipped) {
    const tree: Zippable = Object.create(null);
    for (const { file, name } of entries) tree[name] = new Uint8Array(await file.arrayBuffer());
    data = (await zipFiles(tree)).buffer as ArrayBuffer;
  } else {
    data = await files[0].arrayBuffer();
  }
  const fileName = zipped ? (rootFolder ? `${rootFolder}.zip` : `SaveSync-${id}.zip`) : files[0].name;

  return {
    id,
    gameId: game.id,
    gameName: game.name,
    createdAt: Date.now(),
    fileCount: files.length,
    size,
    storedSize: data.byteLength,
    fileName,
    archive: new Blob([data], {
      type: zipped || /\.zip$/i.test(fileName) ? 'application/zip' : 'application/octet-stream',
    }),
    checksum: await sha256(data),
  };
}

/** True when the file is a ZIP archive (checks the extension and the "PK" signature). */
export async function isZipFile(file: File): Promise<boolean> {
  if (!/\.zip$/i.test(file.name) || file.size < 4) return false;
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  return head[0] === 0x50 && head[1] === 0x4b && [3, 5, 7].includes(head[2]) && head[3] === head[2] + 1;
}

/**
 * Registers a new game and stores its first backup in one transaction.
 * With `archive`, `files` is a single ZIP the player already has, stored as is.
 */
export async function registerGameWithBackup(
  name: string,
  files: File[],
  { cover, catalogId, selectedFolder, archive }: { cover?: Blob; catalogId?: string; selectedFolder?: string; archive?: boolean },
): Promise<{ game: StoredGame; backup: BackupMeta }> {
  if (archive && (files.length !== 1 || !(await isZipFile(files[0])))) throw 'backup-not-zip';
  const game = newGame(name, cover, catalogId);
  const backup = await buildBackup(game, files, !archive, selectedFolder);
  game.saveRoot = backup.fileName!.slice(0, -4);
  await withTransaction('readwrite', (tx) =>
    Promise.all([
      requestToPromise(tx.objectStore('games').add(game)),
      requestToPromise(tx.objectStore('backups').add(backup)),
    ]),
  );
  return { game, backup: toMeta(backup) };
}

export async function backupFromFiles(game: Game, files: File[], fromFolder = false, selectedFolder?: string): Promise<BackupMeta> {
  return storeBackup(await buildBackup(game, files, fromFolder, selectedFolder));
}

/** Reads every file under a linked folder handle and stores it as a ZIP backup. */
export async function backupFromDirectory(game: Game, directory: FileSystemDirectoryHandle): Promise<BackupMeta> {
  const files: File[] = [];
  const paths: string[] = [];
  let total = 0;
  let visited = 0;

  async function walk(dir: FileSystemDirectoryHandle, path: string, depth: number): Promise<void> {
    if (depth > 31) throw 'backup-limit';
    for await (const entry of dir.values()) {
      if (++visited > 4096) throw 'backup-limit';
      const entryPath = `${path}/${entry.name}`;
      if (entry.kind === 'directory') {
        await walk(entry as FileSystemDirectoryHandle, entryPath, depth + 1);
      } else {
        const file = await (entry as FileSystemFileHandle).getFile();
        total += file.size;
        if (files.length >= BACKUP_FILE_LIMIT || total > BACKUP_SIZE_LIMIT) throw 'backup-limit';
        files.push(file);
        paths.push(entryPath);
      }
    }
  }

  try {
    if ((await directory.requestPermission({ mode: 'read' })) !== 'granted') throw 'backup-folder-access';
    await walk(directory, directory.name, 1);
  } catch (error) {
    throw error instanceof DOMException ? 'backup-folder-access' : error;
  }
  return storeBackup(await buildBackup(game, files, true, undefined, paths));
}

/** Saves a backup, moving copies beyond the game's retention limit to the trash. */
async function storeBackup(backup: StoredBackup): Promise<BackupMeta> {
  const keep = await loadRetention(backup.gameId);
  if (keep === null) {
    await withStore('backups', 'readwrite', (s) => s.add(backup));
  } else {
    await withStore('backups', 'readwrite', (s) => {
      const request = s.getAll() as IDBRequest<StoredBackup[]>;
      request.onsuccess = () => {
        const excess = request.result
          .filter((b) => b.gameId === backup.gameId && !b.trashed)
          .sort(newestFirst)
          .slice(keep - 1);
        const now = Date.now();
        for (const old of excess) s.put({ ...old, trashed: true, changedAt: now });
        s.add(backup);
      };
      return request;
    });
  }
  return toMeta(backup);
}

export async function listBackups(): Promise<BackupMeta[]> {
  const backups = await withStore('backups', 'readonly', (s) => s.getAll() as IDBRequest<StoredBackup[]>);
  return backups.map(toMeta).sort(newestFirst);
}

export async function updateBackup(id: string, action: BackupAction): Promise<void> {
  let changed = false;
  await withStore('backups', 'readwrite', (s) => {
    const request = s.get(id) as IDBRequest<StoredBackup | undefined>;
    request.onsuccess = () => {
      const backup = request.result;
      // trash only acts on active copies; recover/purge only on trashed ones.
      if (backup && !!backup.trashed === (action !== 'trash')) {
        if (action === 'purge') s.delete(id);
        else s.put({ ...backup, trashed: action === 'trash', changedAt: Date.now() });
        changed = true;
      }
    };
    return request;
  });
  if (!changed) throw 'backup-not-found';
  if (action === 'purge') await rememberPurge(id);
}

/** Ids removed for good on this device; the next cloud sync deletes them there too. */
export async function loadPurged(): Promise<string[]> {
  return (await withStore('preferences', 'readonly', (s) => s.get('cloud:purged') as IDBRequest<string[] | undefined>)) ?? [];
}

async function rememberPurge(id: string): Promise<void> {
  const purged = await loadPurged();
  if (!purged.includes(id)) await withStore('preferences', 'readwrite', (s) => s.put([...purged, id], 'cloud:purged'));
}

export async function loadRetention(gameId: string): Promise<number | null> {
  return (await withStore('preferences', 'readonly', (s) => s.get(`retention:${gameId}`) as IDBRequest<number | undefined>)) ?? null;
}

export async function saveRetention(gameId: string, keep: number | null): Promise<void> {
  if (keep !== null && (!Number.isInteger(keep) || keep < 1 || keep > 250)) throw 'backup-retention-limit';
  const key = `retention:${gameId}`;
  if (keep === null) await withStore('preferences', 'readwrite', (s) => s.delete(key));
  else await withStore('preferences', 'readwrite', (s) => s.put(keep, key));
  await withStore('games', 'readwrite', (s) => {
    const request = s.get(gameId) as IDBRequest<StoredGame | undefined>;
    request.onsuccess = () => {
      if (request.result) s.put({ ...request.result, changedAt: Date.now() });
    };
    return request;
  });
}

/** Desktop build only: lets the native side copy the linked save folder. */
export function createNativeBackup(gameId: string): Promise<BackupMeta> {
  return invoke<BackupMeta>('create_backup', { gameId });
}

/** Verifies the stored checksum and triggers a browser download. Returns the file name. */
export async function downloadBackup(id: string): Promise<string> {
  const backup = await withStore('backups', 'readonly', (s) => s.get(id) as IDBRequest<StoredBackup | undefined>);
  if (!backup || backup.trashed) throw 'backup-not-found';
  if ((await sha256(await backup.archive.arrayBuffer())) !== backup.checksum) throw 'backup-integrity';
  return downloadBlob(backup.archive, backup.fileName ?? `SaveSync-${backup.id}.zip`);
}

export function downloadBlob(blob: Blob, fileName: string): string {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return link.download;
}

export function supportsDirectoryPicker(): boolean {
  return typeof window.showDirectoryPicker === 'function';
}

export async function loadLinkedDirectory(gameId: string): Promise<FileSystemDirectoryHandle | undefined> {
  const game = await withStore('games', 'readonly', (s) => s.get(gameId) as IDBRequest<StoredGame | undefined>);
  return typeof game?.directory?.values === 'function' ? game.directory : undefined;
}

/** Asks the user for the save folder and stores the handle on the game. Returns null if cancelled. */
export async function linkDirectory(gameId: string): Promise<FileSystemDirectoryHandle | null> {
  if (!window.showDirectoryPicker) throw 'backup-folder-unavailable';
  let directory: FileSystemDirectoryHandle;
  try {
    directory = await window.showDirectoryPicker({ mode: 'read', id: 'savesync-backup' });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return null;
    throw 'backup-folder-access';
  }
  let found = false;
  await withStore('games', 'readwrite', (s) => {
    const request = s.get(gameId) as IDBRequest<StoredGame | undefined>;
    request.onsuccess = () => {
      if (request.result) {
        found = true;
        s.put({ ...request.result, directory, saveRoot: directory.name });
      }
    };
    return request;
  });
  if (!found) throw 'game-not-found';
  return directory;
}

export function backupErrorMessage(error: unknown): string {
  switch (error) {
    case 'backup-folder-access':
      return 'O navegador não liberou a pasta. Vincule novamente a subpasta de saves ou selecione os arquivos manualmente.';
    case 'backup-folder-unavailable':
      return 'Este navegador oferece backup pela seleção manual de arquivos.';
    case 'backup-not-found':
      return 'Esse backup não está disponível.';
    case 'backup-source-missing':
      return 'A pasta de saves autorizada mudou ou está indisponível.';
    case 'backup-destination-invalid':
      return 'Escolha um destino fora das pastas de saves e dos dados do aplicativo.';
    case 'backup-unsafe-entry':
      return 'O backup encontrou arquivos com nomes duplicados, inválidos ou não permitidos.';
    case 'backup-not-zip':
      return 'Esse arquivo não é um ZIP válido. Escolha um arquivo .zip ou a pasta de saves.';
    case 'backup-limit':
      return 'Selecione até 512 arquivos e 64 MB no total.';
    case 'backup-empty':
      return 'Nenhum arquivo de save elegível foi encontrado.';
    case 'backup-changed':
      return 'Um arquivo mudou durante a cópia. Feche o jogo e tente novamente.';
    case 'backup-integrity':
      return 'Falha na verificação de integridade do backup.';
    case 'backup-retention-limit':
      return 'Informe um limite de 1 a 250 cópias.';
    default:
      return 'Não foi possível concluir o backup ou a restauração. Verifique o espaço e as permissões.';
  }
}
