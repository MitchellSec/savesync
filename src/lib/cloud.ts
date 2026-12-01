// Cloud sync for SaveSync (Supabase Auth + Postgres + Storage).
//
// The browser keeps working offline from IndexedDB. When the player is signed in, `syncLibrary`
// merges this device with the account:
//   - games and backups that exist on only one side are copied to the other;
//   - covers, retention limits and trash state follow whichever side changed last;
//   - copies deleted for good on one device are deleted everywhere.
// Backup files are checked with SHA-256 before upload and after download.

import { useEffect, useState } from 'react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { loadPurged, sha256 } from './backups';
import { requestToPromise, withStore, withTransaction, type StoredBackup, type StoredGame } from './db';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
const BUCKET = 'savesync';
/** Per-file limit of the storage bucket (Supabase free plan). */
export const CLOUD_FILE_LIMIT = 50 * 1024 * 1024;

export const cloudConfigured = Boolean(url && key);

let client: Promise<SupabaseClient> | null = null;
/** Loads the Supabase SDK on first use so it stays out of the initial bundle. */
export function supabase(): Promise<SupabaseClient> {
  if (!cloudConfigured) return Promise.reject('cloud-not-configured');
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url!, key!, {
      // Implicit flow: an OAuth return carries the session itself, so it does not depend on a verifier
      // saved in this exact browser.
      auth: { flowType: 'implicit', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage: sessionStore },
    }),
  );
  return client;
}

// ---------- "Manter conectado" ----------
// With "remember" on, the session lives in localStorage and survives closing the browser (automatic login
// on this device). With it off, it lives in sessionStorage and ends when the browser closes.

const REMEMBER_KEY = 'savesync:remember';

function safe<T>(run: () => T, fallback: T): T {
  try {
    return run();
  } catch {
    return fallback;
  }
}

export function loadRemember(): boolean {
  return safe(() => localStorage.getItem(REMEMBER_KEY) !== '0', true);
}

export function saveRemember(remember: boolean): void {
  safe(() => localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0'), undefined);
}

const sessionStore = {
  getItem: (k: string) => safe(() => localStorage.getItem(k) ?? sessionStorage.getItem(k), null),
  setItem: (k: string, v: string) =>
    safe(() => {
      const [keep, drop] = loadRemember() ? [localStorage, sessionStorage] : [sessionStorage, localStorage];
      keep.setItem(k, v);
      drop.removeItem(k);
    }, undefined),
  removeItem: (k: string) =>
    safe(() => {
      localStorage.removeItem(k);
      sessionStorage.removeItem(k);
    }, undefined),
};

// ---------- Auth ----------

export type CloudSession = { status: 'off' } | { status: 'loading' } | { status: 'signed-out' } | { status: 'signed-in'; session: Session };

export function useCloudSession(): CloudSession {
  const [state, setState] = useState<CloudSession>(cloudConfigured ? { status: 'loading' } : { status: 'off' });
  useEffect(() => {
    if (!cloudConfigured) return;
    let active = true;
    let unsubscribe = () => {};
    supabase()
      .then(async (sb) => {
        const { data } = await sb.auth.getSession();
        if (!active) return;
        setState(data.session ? { status: 'signed-in', session: data.session } : { status: 'signed-out' });
        const sub = sb.auth.onAuthStateChange((_event, session) => {
          if (active) setState(session ? { status: 'signed-in', session } : { status: 'signed-out' });
        });
        unsubscribe = () => sub.data.subscription.unsubscribe();
      })
      .catch(() => active && setState({ status: 'signed-out' }));
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);
  return state;
}

function redirectTo(): string {
  return window.location.origin + window.location.pathname;
}

/**
 * True when the page was opened from a password-reset e-mail link. Read once at startup, before the
 * Supabase client consumes and clears the URL hash.
 */
export const openedFromRecoveryLink = /(^|[#&?])type=recovery(&|$)/.test(window.location.hash + window.location.search);

/** Maps a Supabase auth error to one of our message keys. */
function authError(error: { status?: number; code?: string; message: string }): string {
  const code = error.code ?? '';
  const msg = error.message.toLowerCase();
  if (error.status === 429 || code.includes('rate_limit')) return 'cloud-rate-limit';
  if (code === 'invalid_credentials' || msg.includes('invalid login')) return 'auth-invalid-credentials';
  if (code === 'email_not_confirmed' || msg.includes('not confirmed')) return 'auth-email-not-confirmed';
  if (code === 'user_already_exists' || code === 'email_exists' || msg.includes('already registered')) return 'auth-user-exists';
  if (code === 'weak_password' || msg.includes('password')) return 'auth-weak-password';
  if (code === 'otp_expired' || msg.includes('expired') || msg.includes('invalid')) return 'auth-bad-code';
  if (code === 'email_address_invalid' || msg.includes('email address')) return 'auth-bad-email';
  if (code === 'over_email_send_rate_limit') return 'cloud-rate-limit';
  return 'cloud-auth';
}

/**
 * Creates the account. If the project requires e-mail confirmation, Supabase e-mails a confirmation link.
 * Returns 'confirm' when that link must be opened first, 'signed-in' when the account is ready.
 */
export async function signUpWithPassword(email: string, password: string): Promise<'confirm' | 'signed-in'> {
  const { data, error } = await (await supabase()).auth.signUp({ email, password, options: { emailRedirectTo: redirectTo() } });
  if (error) throw authError(error);
  // Supabase hides "already registered" to avoid leaking accounts: it returns a user with no identities.
  if (data.user && data.user.identities?.length === 0) throw 'auth-user-exists';
  return data.session ? 'signed-in' : 'confirm';
}

export async function signInWithPassword(email: string, password: string): Promise<void> {
  const { error } = await (await supabase()).auth.signInWithPassword({ email, password });
  if (error) throw authError(error);
}

export async function sendPasswordResetLink(email: string): Promise<void> {
  const { error } = await (await supabase()).auth.resetPasswordForEmail(email, { redirectTo: redirectTo() });
  if (error) throw authError(error);
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await (await supabase()).auth.updateUser({ password });
  if (error) throw authError(error);
}

/** Our own rule, stricter than Supabase's default: 8+ characters with letters and numbers. */
export function passwordProblem(password: string): string | undefined {
  if (password.length < 8) return 'A senha precisa ter pelo menos 8 caracteres.';
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) return 'Use letras e números na senha.';
  return undefined;
}

export async function signOut(): Promise<void> {
  await (await supabase()).auth.signOut();
}

/** Reads the error Supabase appends to the URL when an e-mail link fails (e.g. expired), then cleans the URL. */
export function takeAuthErrorFromUrl(): string | undefined {
  const params = new URLSearchParams(window.location.hash.slice(1) || window.location.search);
  const description = params.get('error_description');
  if (!description) return undefined;
  window.history.replaceState(null, '', window.location.pathname);
  return /expired|invalid/i.test(description) ? 'Esse link expirou ou já foi usado. Peça um novo.' : 'O login não foi concluído. Tente de novo.';
}

// ---------- Sync ----------

interface GameRow {
  id: string;
  name: string;
  catalog_id: string | null;
  keep: number | null;
  cover_checksum: string | null;
  cover_type: string | null;
  changed_at: number;
}

interface BackupRow {
  id: string;
  game_id: string;
  game_name: string;
  created_at: number;
  file_count: number;
  size: number;
  stored_size: number;
  file_name: string | null;
  checksum: string;
  trashed: boolean;
  changed_at: number;
}

export interface SyncResult {
  uploaded: number;
  downloaded: number;
  updated: number;
  deleted: number;
  /** Copies too large for the cloud bucket; they stay only on this device. */
  tooLarge: number;
  at: number;
}

const coverPath = (uid: string, gameId: string) => `${uid}/covers/${gameId}`;
const backupPath = (uid: string, backupId: string) => `${uid}/backups/${backupId}`;

async function checksumOf(blob: Blob): Promise<string> {
  return sha256(await blob.arrayBuffer());
}

function fail(error: unknown): never {
  if (error === 'backup-integrity') throw error;
  throw 'cloud-sync';
}

async function upload(path: string, blob: Blob) {
  const { error } = await (await supabase()).storage.from(BUCKET).upload(path, blob, { upsert: true, contentType: blob.type || 'application/octet-stream' });
  if (error) fail(error);
}

async function download(path: string, type: string): Promise<Blob> {
  const { data, error } = await (await supabase()).storage.from(BUCKET).download(path);
  if (error || !data) fail(error);
  return new Blob([await data.arrayBuffer()], { type });
}

async function removeObjects(paths: string[]) {
  if (!paths.length) return;
  const { error } = await (await supabase()).storage.from(BUCKET).remove(paths);
  if (error) fail(error);
}

const syncedKey = (uid: string) => `cloud:synced:${uid}`;
const lastSyncKey = (uid: string) => `cloud:last:${uid}`;

export async function loadLastSync(uid: string): Promise<number | undefined> {
  return withStore('preferences', 'readonly', (s) => s.get(lastSyncKey(uid)) as IDBRequest<number | undefined>);
}

let running: Promise<SyncResult> | null = null;

/** Merges this device with the signed-in account. Concurrent calls share one run. */
export function syncLibrary(session: Session, onProgress?: (text: string) => void): Promise<SyncResult> {
  running ??= runSync(session.user.id, onProgress).finally(() => {
    running = null;
  });
  return running;
}

async function runSync(uid: string, onProgress?: (text: string) => void): Promise<SyncResult> {
  const sb = await supabase();
  const result: SyncResult = { uploaded: 0, downloaded: 0, updated: 0, deleted: 0, tooLarge: 0, at: Date.now() };
  onProgress?.('Lendo a nuvem');

  const [{ data: remoteGames, error: gErr }, { data: remoteBackups, error: bErr }] = await Promise.all([
    sb.from('games').select('id,name,catalog_id,keep,cover_checksum,cover_type,changed_at'),
    sb.from('backups').select('id,game_id,game_name,created_at,file_count,size,stored_size,file_name,checksum,trashed,changed_at'),
  ]);
  if (gErr || bErr) fail(gErr ?? bErr);
  const rGames = new Map((remoteGames as GameRow[]).map((g) => [g.id, g]));
  const rBackups = new Map((remoteBackups as BackupRow[]).map((b) => [b.id, b]));

  const [games, backups, synced, purged] = await withTransaction('readonly', (tx) =>
    Promise.all([
      requestToPromise(tx.objectStore('games').getAll() as IDBRequest<StoredGame[]>),
      requestToPromise(tx.objectStore('backups').getAll() as IDBRequest<StoredBackup[]>),
      requestToPromise(tx.objectStore('preferences').get(syncedKey(uid)) as IDBRequest<string[] | undefined>),
      loadPurged(),
    ]),
  );
  const keeps = new Map<string, number>();
  for (const g of games) {
    const keep = await withStore('preferences', 'readonly', (s) => s.get(`retention:${g.id}`) as IDBRequest<number | undefined>);
    if (keep !== undefined) keeps.set(g.id, keep);
  }
  const wasSynced = new Set(synced ?? []);
  const lGames = new Map(games.map((g) => [g.id, g]));
  const lBackups = new Map(backups.map((b) => [b.id, b]));

  // 1. Copies deleted for good here are deleted in the cloud.
  const purgeHere = purged.filter((id) => rBackups.has(id));
  if (purgeHere.length) {
    onProgress?.('Apagando cópias removidas');
    await removeObjects(purgeHere.map((id) => backupPath(uid, id)));
    const { error } = await sb.from('backups').delete().in('id', purgeHere);
    if (error) fail(error);
    for (const id of purgeHere) rBackups.delete(id);
    result.deleted += purgeHere.length;
  }

  // 2. Copies that were synced before and are gone from the cloud were deleted on another device.
  const goneRemotely = backups.filter((b) => wasSynced.has(b.id) && !rBackups.has(b.id));
  if (goneRemotely.length) {
    await withStore('backups', 'readwrite', (s) => {
      let last: IDBRequest = s.count();
      for (const b of goneRemotely) last = s.delete(b.id);
      return last;
    });
    for (const b of goneRemotely) lBackups.delete(b.id);
    result.deleted += goneRemotely.length;
  }

  // 3. Games: push new/changed local ones, pull newer remote state.
  for (const game of lGames.values()) {
    const remote = rGames.get(game.id);
    const changedAt = game.changedAt ?? 0;
    const keep = keeps.get(game.id) ?? null;
    const coverChecksum = game.cover ? await checksumOf(game.cover) : null;
    if (!remote || changedAt > remote.changed_at) {
      onProgress?.(`Enviando ${game.name}`);
      if (game.cover && coverChecksum !== remote?.cover_checksum) await upload(coverPath(uid, game.id), game.cover);
      if (!game.cover && remote?.cover_checksum) await removeObjects([coverPath(uid, game.id)]);
      const { error } = await sb.from('games').upsert({
        user_id: uid,
        id: game.id,
        name: game.name,
        catalog_id: game.catalogId ?? null,
        keep,
        cover_checksum: coverChecksum,
        cover_type: game.cover?.type || null,
        changed_at: changedAt,
      });
      if (error) fail(error);
      rGames.set(game.id, { id: game.id, name: game.name, catalog_id: game.catalogId ?? null, keep, cover_checksum: coverChecksum, cover_type: game.cover?.type || null, changed_at: changedAt });
      if (remote) result.updated++;
      else result.uploaded++;
    } else if (remote.changed_at > changedAt) {
      onProgress?.(`Atualizando ${game.name}`);
      const next: StoredGame = { ...game, changedAt: remote.changed_at };
      if (remote.cover_checksum !== coverChecksum) {
        if (remote.cover_checksum) next.cover = await download(coverPath(uid, game.id), remote.cover_type ?? 'image/webp');
        else delete next.cover;
      }
      await writeGame(next, remote.keep);
      result.updated++;
    }
  }

  // 4. Backups: upload what only exists here, reconcile trash state.
  for (const backup of lBackups.values()) {
    const remote = rBackups.get(backup.id);
    const changedAt = backup.changedAt ?? backup.createdAt;
    if (!remote) {
      if (!rGames.has(backup.gameId)) continue; // game not uploaded (should not happen)
      if (backup.storedSize > CLOUD_FILE_LIMIT) {
        result.tooLarge++;
        continue;
      }
      onProgress?.(`Enviando backup de ${backup.gameName}`);
      if ((await checksumOf(backup.archive)) !== backup.checksum) fail('backup-integrity');
      await upload(backupPath(uid, backup.id), backup.archive);
      const { error } = await sb.from('backups').insert({
        user_id: uid,
        id: backup.id,
        game_id: backup.gameId,
        game_name: backup.gameName,
        created_at: backup.createdAt,
        file_count: backup.fileCount,
        size: backup.size,
        stored_size: backup.storedSize,
        file_name: backup.fileName ?? null,
        checksum: backup.checksum,
        trashed: !!backup.trashed,
        changed_at: changedAt,
      });
      if (error) fail(error);
      rBackups.set(backup.id, { ...toRow(backup), changed_at: changedAt });
      result.uploaded++;
    } else if (!!remote.trashed !== !!backup.trashed) {
      if (changedAt >= remote.changed_at) {
        const { error } = await sb.from('backups').update({ trashed: !!backup.trashed, changed_at: changedAt }).eq('id', backup.id);
        if (error) fail(error);
      } else {
        await withStore('backups', 'readwrite', (s) => s.put({ ...backup, trashed: remote.trashed, changedAt: remote.changed_at }));
      }
      result.updated++;
    }
  }

  // 5. Pull games and backups that only exist in the cloud.
  for (const remote of rGames.values()) {
    if (lGames.has(remote.id)) continue;
    onProgress?.(`Baixando ${remote.name}`);
    const game: StoredGame = {
      id: remote.id,
      name: remote.name,
      saveRoot: null,
      changedAt: remote.changed_at,
      ...(remote.catalog_id && { catalogId: remote.catalog_id }),
    };
    if (remote.cover_checksum) game.cover = await download(coverPath(uid, remote.id), remote.cover_type ?? 'image/webp');
    await writeGame(game, remote.keep);
    lGames.set(game.id, game);
    result.downloaded++;
  }
  for (const remote of rBackups.values()) {
    if (lBackups.has(remote.id) || purged.includes(remote.id) || !lGames.has(remote.game_id)) continue;
    onProgress?.(`Baixando backup de ${remote.game_name}`);
    const zipped = !remote.file_name || /\.zip$/i.test(remote.file_name);
    const archive = await download(backupPath(uid, remote.id), zipped ? 'application/zip' : 'application/octet-stream');
    if ((await checksumOf(archive)) !== remote.checksum) fail('backup-integrity');
    const stored: StoredBackup = {
      id: remote.id,
      gameId: remote.game_id,
      gameName: remote.game_name,
      createdAt: remote.created_at,
      fileCount: remote.file_count,
      size: remote.size,
      storedSize: remote.stored_size,
      ...(remote.file_name && { fileName: remote.file_name }),
      ...(remote.trashed && { trashed: true }),
      changedAt: remote.changed_at,
      archive,
      checksum: remote.checksum,
    };
    await withStore('backups', 'readwrite', (s) => s.put(stored));
    lBackups.set(stored.id, stored);
    result.downloaded++;
  }

  // 6. Remember what is now on both sides.
  const both = [...lBackups.keys()].filter((id) => rBackups.has(id));
  await withTransaction('readwrite', async (tx) => {
    const prefs = tx.objectStore('preferences');
    prefs.put(both, syncedKey(uid));
    prefs.put(result.at, lastSyncKey(uid));
    prefs.put(
      purged.filter((id) => !purgeHere.includes(id) && rBackups.has(id)),
      'cloud:purged',
    );
  });
  return result;
}

function toRow(b: StoredBackup): BackupRow {
  return {
    id: b.id,
    game_id: b.gameId,
    game_name: b.gameName,
    created_at: b.createdAt,
    file_count: b.fileCount,
    size: b.size,
    stored_size: b.storedSize,
    file_name: b.fileName ?? null,
    checksum: b.checksum,
    trashed: !!b.trashed,
    changed_at: b.changedAt ?? b.createdAt,
  };
}

async function writeGame(game: StoredGame, keep: number | null) {
  await withTransaction('readwrite', async (tx) => {
    tx.objectStore('games').put(game);
    const prefs = tx.objectStore('preferences');
    if (keep === null) prefs.delete(`retention:${game.id}`);
    else prefs.put(keep, `retention:${game.id}`);
  });
}

export function cloudErrorMessage(error: unknown): string {
  switch (error) {
    case 'cloud-rate-limit':
      return 'Muitos e-mails pedidos em pouco tempo. Aguarde alguns minutos e tente de novo.';
    case 'auth-invalid-credentials':
      return 'E-mail ou senha incorretos.';
    case 'auth-email-not-confirmed':
      return 'Confirme seu e-mail tocando no botão que enviamos antes de entrar. Confira também o spam.';
    case 'auth-user-exists':
      return 'Já existe uma conta com esse e-mail. Entre com sua senha.';
    case 'auth-weak-password':
      return 'Essa senha não foi aceita. Use pelo menos 8 caracteres, com letras e números.';
    case 'auth-bad-code':
      return 'Esse link expirou ou já foi usado. Peça um novo.';
    case 'auth-bad-email':
      return 'Esse e-mail não é válido.';
    case 'cloud-auth':
      return 'Não foi possível iniciar o login. Verifique a internet e tente de novo.';
    case 'backup-integrity':
      return 'Um backup não passou na verificação de integridade e não foi sincronizado.';
    case 'cloud-not-configured':
      return 'A nuvem não está configurada nesta instalação.';
    default:
      if (error instanceof DOMException && error.name === 'QuotaExceededError') return 'Falta espaço no navegador para baixar os backups da nuvem.';
      return 'Não foi possível sincronizar agora. Verifique a internet e tente de novo.';
  }
}
