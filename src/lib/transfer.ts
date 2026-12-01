// .savesync library file:
//   [0..8)   magic "SAVESYNC"
//   [8..12)  manifest length (uint32, big-endian)
//   [12..76) SHA-256 of the manifest (hex)
//   manifest JSON, then every cover and backup blob in manifest order.

import { isAllowedFileName, sha256 } from './backups';
import { requestToPromise, withTransaction, type StoredBackup, type StoredGame } from './db';

const MAGIC = 'SAVESYNC';
const HEADER_SIZE = 76;
const MANIFEST_LIMIT = 8 * 1024 * 1024;
const FILE_LIMIT = 2 * 1024 * 1024 * 1024;
const BACKUP_SIZE_MAX = 72 * 1024 * 1024;
const encoder = new TextEncoder();
const strictDecoder = new TextDecoder('utf-8', { fatal: true });
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const HASH = /^[a-f0-9]{64}$/;
const COVER_TYPES = new Set(['image/webp', 'image/png', 'image/jpeg']);

interface BlobRef {
  size: number;
  checksum: string;
}

interface ManifestGame {
  id: string;
  name: string;
  catalogId?: string;
  keep?: number;
  cover?: BlobRef & { type: string };
}

type ManifestBackup = Omit<StoredBackup, 'archive' | 'retentionPending'>;

interface Manifest {
  version: 1;
  games: ManifestGame[];
  backups: ManifestBackup[];
}

export interface ParsedLibrary {
  games: { keep?: number; game: StoredGame }[];
  backups: StoredBackup[];
}

export interface ImportTotals {
  games: number;
  backups: number;
  trashed: number;
  skipped: number;
}

function invalid(): never {
  throw 'transfer-invalid';
}

function asObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid();
  return value as Record<string, unknown>;
}

function asString(value: unknown, check: (s: string) => boolean): string {
  if (typeof value !== 'string' || !check(value)) invalid();
  return value;
}

function asInt(value: unknown, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) invalid();
  return value;
}

function optional<T>(value: unknown, parse: (v: unknown) => T): T | undefined {
  return value === undefined ? undefined : parse(value);
}

const asId = (v: unknown) => asString(v, (s) => UUID.test(s));
const asName = (v: unknown) => asString(v, (s) => !!s.trim() && s.length <= 200 && !/\p{Cc}/u.test(s));
const asHash = (v: unknown) => asString(v, (s) => HASH.test(s));

function parseGame(value: unknown): ManifestGame {
  const o = asObject(value);
  const cover = optional(o.cover, (c) => {
    const co = asObject(c);
    return {
      size: asInt(co.size, 1, 12 * 1024 * 1024),
      checksum: asHash(co.checksum),
      type: asString(co.type, (t) => COVER_TYPES.has(t)),
    };
  });
  return {
    id: asId(o.id),
    name: asName(o.name),
    catalogId: optional(o.catalogId, (v) => asString(v, (s) => /^[a-z0-9-]{1,100}$/.test(s))),
    keep: optional(o.keep, (v) => asInt(v, 1, 250)),
    cover,
  };
}

function parseBackup(value: unknown): ManifestBackup {
  const o = asObject(value);
  return {
    id: asId(o.id),
    gameId: asId(o.gameId),
    gameName: asName(o.gameName),
    createdAt: asInt(o.createdAt, 0, 8.64e15),
    fileCount: asInt(o.fileCount, 1, 512),
    size: asInt(o.size, 0, BACKUP_SIZE_MAX),
    storedSize: asInt(o.storedSize, 0, BACKUP_SIZE_MAX),
    fileName: optional(o.fileName, (v) => asString(v, (s) => s.length <= 512 && isAllowedFileName(s))),
    trashed: optional(o.trashed, (v) => {
      if (typeof v !== 'boolean') invalid();
      return v;
    }),
    checksum: asHash(o.checksum),
  };
}

function parseManifest(bytes: ArrayBuffer): Manifest {
  let raw: unknown;
  try {
    raw = JSON.parse(strictDecoder.decode(bytes));
  } catch {
    invalid();
  }
  const o = asObject(raw);
  if (o.version !== 1) throw 'transfer-version';
  if (!Array.isArray(o.games) || !Array.isArray(o.backups)) invalid();
  const games = o.games.map(parseGame);
  const backups = o.backups.map(parseBackup);
  const gameIds = new Set(games.map((g) => g.id));
  if (
    gameIds.size !== games.length ||
    new Set(backups.map((b) => b.id)).size !== backups.length ||
    backups.some((b) => !gameIds.has(b.gameId))
  ) {
    invalid();
  }
  return { version: 1, games, backups };
}

async function blobRef(blob: Blob): Promise<BlobRef> {
  return { size: blob.size, checksum: await sha256(await blob.arrayBuffer()) };
}

export async function exportLibrary(): Promise<Blob> {
  const [games, backups, prefKeys, prefValues] = await withTransaction('readonly', (tx) =>
    Promise.all([
      requestToPromise(tx.objectStore('games').getAll() as IDBRequest<StoredGame[]>),
      requestToPromise(tx.objectStore('backups').getAll() as IDBRequest<StoredBackup[]>),
      requestToPromise(tx.objectStore('preferences').getAllKeys()),
      requestToPromise(tx.objectStore('preferences').getAll()),
    ]),
  );
  const prefs = new Map(prefKeys.map((key, i) => [key, prefValues[i]]));
  const manifest: Manifest = { version: 1, games: [], backups: [] };
  const blobs: Blob[] = [];
  const blobTotal =
    games.reduce((sum, g) => sum + (g.cover?.size ?? 0), 0) + backups.reduce((sum, b) => sum + b.archive.size, 0);
  if (blobTotal > FILE_LIMIT) throw 'transfer-limit';

  for (const { id, name, catalogId, cover } of games) {
    const keep = prefs.get(`retention:${id}`);
    manifest.games.push({
      id,
      name,
      catalogId,
      keep: typeof keep === 'number' ? keep : undefined,
      cover: cover && { ...(await blobRef(cover)), type: cover.type },
    });
    if (cover) blobs.push(cover);
  }
  for (const { archive, retentionPending: _pending, ...meta } of backups) {
    if (archive.size !== meta.storedSize || (await blobRef(archive)).checksum !== meta.checksum) {
      throw 'transfer-integrity';
    }
    manifest.backups.push(meta);
    blobs.push(archive);
  }

  const manifestBytes = encoder.encode(JSON.stringify(manifest));
  if (manifestBytes.byteLength > MANIFEST_LIMIT || blobTotal + manifestBytes.byteLength + HEADER_SIZE > FILE_LIMIT) {
    throw 'transfer-limit';
  }
  parseManifest(manifestBytes.buffer as ArrayBuffer); // sanity check: what we write must be importable

  const header = new Uint8Array(HEADER_SIZE);
  header.set(encoder.encode(MAGIC));
  new DataView(header.buffer).setUint32(8, manifestBytes.byteLength);
  header.set(encoder.encode(await sha256(manifestBytes)), 12);
  return new Blob([header, manifestBytes, ...blobs], { type: 'application/octet-stream' });
}

export async function readLibraryFile(file: Blob): Promise<ParsedLibrary> {
  if (file.size > FILE_LIMIT) throw 'transfer-limit';
  if (file.size < HEADER_SIZE) invalid();
  const header = await file.slice(0, HEADER_SIZE).arrayBuffer();
  if (new Uint8Array(header, 0, 8).some((byte, i) => byte !== MAGIC.charCodeAt(i))) invalid();
  const manifestSize = new DataView(header).getUint32(8);
  if (!manifestSize || manifestSize > MANIFEST_LIMIT || HEADER_SIZE + manifestSize > file.size) invalid();

  let offset = HEADER_SIZE + manifestSize;
  const manifestBytes = await file.slice(HEADER_SIZE, offset).arrayBuffer();
  if ((await sha256(manifestBytes)) !== new TextDecoder().decode(header.slice(12))) throw 'transfer-integrity';
  const manifest = parseManifest(manifestBytes);

  async function nextBlob(ref: BlobRef, type: string): Promise<Blob> {
    if (offset + ref.size > file.size) invalid();
    const blob = file.slice(offset, offset + ref.size, type);
    offset += ref.size;
    if ((await blobRef(blob)).checksum !== ref.checksum) throw 'transfer-integrity';
    return blob;
  }

  const games: ParsedLibrary['games'] = [];
  for (const { id, name, catalogId, keep, cover } of manifest.games) {
    games.push({
      keep,
      game: { id, name, catalogId, saveRoot: null, ...(cover && { cover: await nextBlob(cover, cover.type) }) },
    });
  }
  const backups: StoredBackup[] = [];
  for (const meta of manifest.backups) {
    const zipped = !meta.fileName || /\.zip$/i.test(meta.fileName);
    const archive = await nextBlob(
      { size: meta.storedSize, checksum: meta.checksum },
      zipped ? 'application/zip' : 'application/octet-stream',
    );
    backups.push({ ...meta, archive });
  }
  if (offset !== file.size) invalid();
  return { games, backups };
}

/** Counts what an import would add; with `apply`, writes the new records (existing ids are kept). */
export function importLibrary(library: ParsedLibrary, apply = false): Promise<ImportTotals> {
  return withTransaction(apply ? 'readwrite' : 'readonly', async (tx) => {
    const gamesStore = tx.objectStore('games');
    const backupsStore = tx.objectStore('backups');
    const [gameKeys, backupKeys] = await Promise.all([
      requestToPromise(gamesStore.getAllKeys()),
      requestToPromise(backupsStore.getAllKeys()),
    ]);
    const existingGames = new Set(gameKeys);
    const existingBackups = new Set(backupKeys);
    const newGames = library.games.filter(({ game }) => !existingGames.has(game.id));
    const newBackups = library.backups.filter(({ id }) => !existingBackups.has(id));

    if (apply) {
      const prefs = tx.objectStore('preferences');
      for (const { game, keep } of newGames) {
        gamesStore.add(game);
        if (keep !== undefined) prefs.put(keep, `retention:${game.id}`);
      }
      for (const backup of newBackups) backupsStore.add(backup);
    }
    return {
      games: newGames.length,
      backups: newBackups.length,
      trashed: newBackups.filter((b) => b.trashed).length,
      skipped: library.games.length + library.backups.length - newGames.length - newBackups.length,
    };
  });
}

export function transferErrorMessage(error: unknown): string {
  if (error === 'transfer-integrity') return 'A verificação de integridade falhou. Confira o arquivo antes de tentar de novo.';
  if (error === 'transfer-invalid') return 'O arquivo está incompleto ou tem um formato inválido.';
  if (error === 'transfer-version') return 'Esta versão do SaveSync não aceita o formato desse arquivo.';
  if (error === 'transfer-limit') return 'A transferência aceita arquivos de até 2 GB.';
  if (error instanceof DOMException && error.name === 'QuotaExceededError') {
    return 'Falta espaço no navegador para concluir a importação.';
  }
  return 'Não foi possível concluir a transferência. Tente novamente.';
}
