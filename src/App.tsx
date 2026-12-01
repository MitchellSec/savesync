import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Cloud,
  LibraryBig,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  RotateCcwClock,
  Search,
  Settings2,
  type LucideIcon,
} from 'lucide-react';
import logo from './assets/savesync-logo.webp';
import {
  DEFAULT_SECTION,
  SECTION_LABELS,
  loadLastTransfer,
  loadStartupSection,
  saveLastTransfer,
  storageErrorMessage,
  type Section,
  type TransferRecord,
} from './lib/preferences';
import { AccentPicker } from './components/AccentPicker';
import { CatalogDiscovery } from './components/CatalogDiscovery';
import { CloudPanel } from './components/CloudPanel';
import type { CatalogGame } from './lib/catalog';
import { GridBackground } from './components/GridBackground';
import { LoginScreen } from './components/LoginScreen';
import { NoAccountLibraryNotice } from './components/NoAccountLibraryNotice';
import { setActiveAccount } from './lib/db';
import { cloudErrorMessage, loadLastSync, openedFromRecoveryLink, syncLibrary, useCloudSession, type SyncResult } from './lib/cloud';
import { BackupHistory } from './components/BackupHistory';
import { Library } from './components/Library';
import { StartupPreferenceForm } from './components/StartupPreferenceForm';
import { TransferPanel } from './components/TransferPanel';

export const APP_VERSION = '0.9.0';
const AUTO_SYNC_DELAY = 4000;
const MOBILE_BREAKPOINT = 760;

const SECTION_ICONS: Record<Section, LucideIcon> = {
  library: LibraryBig,
  history: RotateCcwClock,
  sync: RefreshCw,
  catalog: Search,
  settings: Settings2,
};

const SECTION_DESCRIPTIONS: Record<Section, string> = {
  library: 'Organize seus jogos e crie backups dos seus saves.',
  history: 'Acesse e baixe os backups deste navegador.',
  sync: 'Guarde seus saves na nuvem ou transfira a biblioteca com um arquivo .savesync.',
  catalog: 'Pesquise um jogo e veja onde ele guarda os saves.',
  settings: 'Ajuste as preferências do aplicativo neste dispositivo.',
};

/** The rail shows only these two; backups, sync and the catalog are tabs inside settings. */
const NAV_SECTIONS: Section[] = ['library', 'settings'];
type SettingsTab = Exclude<Section, 'library'>;
const SETTINGS_TABS: SettingsTab[] = ['settings', 'history', 'sync', 'catalog'];
const SETTINGS_TAB_INFO: Record<SettingsTab, { label: string; icon: LucideIcon }> = {
  settings: { label: 'Geral', icon: Settings2 },
  history: { label: 'Backups', icon: RotateCcwClock },
  sync: { label: 'Sincronização', icon: RefreshCw },
  catalog: { label: 'Catálogo', icon: Search },
};

const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const timeOnly = new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short' });

type Preferences = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; startupSection: Section };

export function App() {
  const cloud = useCloudSession();

  // Opened from a password-reset e-mail: Supabase signs the player in, then we ask for the new password.
  const [recovering, setRecovering] = useState(openedFromRecoveryLink);
  if (recovering && cloud.status === 'loading') return <LoginScreen loading />;
  if (recovering && cloud.status === 'signed-in') {
    return <LoginScreen loading={false} resetPassword onPasswordReset={() => setRecovering(false)} />;
  }

  // Signing in is required: without an account there is no library.
  if (cloud.status !== 'signed-in') {
    return <LoginScreen loading={cloud.status === 'loading'} unavailable={cloud.status === 'off'} />;
  }

  // Each account reads and writes only its own local library. The key remounts everything when the
  // account changes, so nothing from the previous account stays on screen or in memory.
  const accountId = cloud.session.user.id;
  setActiveAccount(accountId);
  return <MainApp key={accountId} cloud={cloud} />;
}

const SCAN_EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

/**
 * Reveals the workspace left to right behind a 1px white scan line (320 ms). Content stays
 * visible by default, so a failed animation never hides the page; a new scan replaces the last.
 * Under reduced motion the view only fades up from 0.5, keeping the change legible without movement.
 */
function scanIn(el: HTMLElement) {
  if (typeof el.animate !== 'function') return;
  el.getAnimations({ subtree: false }).forEach((a) => a.cancel());
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.animate([{ opacity: 0.5 }, { opacity: 1 }], { duration: 140, easing: 'ease-out' });
    return;
  }
  // The line rides the reveal's leading edge (same duration and curve), then fades at the right edge.
  const reveal = { duration: 320, easing: SCAN_EASE };
  el.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], reveal);
  el.animate([{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }], { ...reveal, pseudoElement: '::after' });
  el.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: 440, pseudoElement: '::after' });
}

export function MainApp({ cloud }: { cloud: ReturnType<typeof useCloudSession> }) {
  const [section, setSection] = useState<Section>(DEFAULT_SECTION);
  const [prefs, setPrefs] = useState<Preferences>({ status: 'loading' });
  const [prefsReload, setPrefsReload] = useState(0);
  const [libraryKey, setLibraryKey] = useState(0);
  const [backupRevision, setBackupRevision] = useState(0);
  const [selectedGameId, setSelectedGameId] = useState<string>();
  const [menuOpen, setMenuOpen] = useState(() => window.innerWidth > MOBILE_BREAKPOINT);
  const [activity, setActivity] = useState<string>();
  const [lastTransfer, setLastTransfer] = useState<TransferRecord>();
  const menuButton = useRef<HTMLButtonElement>(null);
  const userNavigated = useRef(false);
  const pageHeading = useRef<HTMLHeadingElement>(null);
  const workspace = useRef<HTMLElement>(null);
  const keepFocus = useRef(false);
  const [catalogRequest, setCatalogRequest] = useState<CatalogGame>();
  const session = cloud.status === 'signed-in' ? cloud.session : undefined;
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<number>();
  const [syncResult, setSyncResult] = useState<SyncResult>();
  const [syncError, setSyncError] = useState<string>();

  const runSync = useCallback(async () => {
    if (!session) return;
    setSyncing(true);
    setSyncError(undefined);
    try {
      const result = await syncLibrary(session, setActivity);
      setSyncResult(result);
      setLastSync(result.at);
      if (result.downloaded || result.updated || result.deleted) {
        setLibraryKey((k) => k + 1);
        setBackupRevision((r) => r + 1);
      }
    } catch (error) {
      setSyncError(cloudErrorMessage(error));
    } finally {
      setSyncing(false);
      setActivity(undefined);
    }
  }, [session]);

  // Sync when the player signs in or opens the app signed in.
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    loadLastSync(userId).then(setLastSync).catch(() => {});
    void runSync();
    const timer = window.setInterval(() => void runSync(), 5 * 60_000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // After a backup changes, push it to the cloud shortly afterwards.
  const firstRevision = useRef(true);
  useEffect(() => {
    if (firstRevision.current) {
      firstRevision.current = false;
      return;
    }
    if (!userId || syncing) return;
    const timer = window.setTimeout(() => void runSync(), AUTO_SYNC_DELAY);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backupRevision, userId]);

  useEffect(() => {
    let active = true;
    loadStartupSection()
      .then((startup) => {
        if (!active) return;
        setPrefs({ status: 'ready', startupSection: startup });
        if (!userNavigated.current) setSection(startup);
      })
      .catch((error) => {
        if (active) setPrefs({ status: 'error', message: storageErrorMessage(error) });
      });
    return () => {
      active = false;
    };
  }, [prefsReload]);

  useEffect(() => {
    if (keepFocus.current) keepFocus.current = false;
    else if (userNavigated.current) pageHeading.current?.focus();
  }, [section, selectedGameId]);

  // Each view arrives the way a code is read: a scan line crosses the workspace and reveals it.
  useLayoutEffect(() => {
    if (workspace.current) scanIn(workspace.current);
  }, [section, selectedGameId]);

  useEffect(() => {
    let active = true;
    loadLastTransfer()
      .then((record) => {
        if (active && record) setLastTransfer((current) => current ?? record);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function navigate(next: Section) {
    userNavigated.current = true;
    setSelectedGameId(undefined);
    setSection(next);
    if (window.innerWidth <= MOBILE_BREAKPOINT) setMenuOpen(false);
    if (section === next) pageHeading.current?.focus();
  }

  function closeGame() {
    userNavigated.current = true;
    setSelectedGameId(undefined);
  }

  function recordTransfer(record: TransferRecord) {
    setLastTransfer(record);
    saveLastTransfer(record).catch(() => {});
  }

  /** Opens one part of the settings page without moving focus away from its tabs. */
  function openSettingsTab(next: Section) {
    keepFocus.current = true;
    setSection(next);
  }

  const onGamePage = section === 'library' && !!selectedGameId;
  // Backups and sync live inside settings: the rail lights "Configurações" for all three.
  const navSection: Section = section === 'library' ? 'library' : 'settings';
  const MenuIcon = menuOpen ? PanelLeftClose : PanelLeftOpen;
  const syncStatus =
    activity ??
    (session
      ? syncError
        ? 'Falha na sincronização'
        : lastSync
          ? 'Nuvem sincronizada às ' + timeOnly.format(lastSync)
          : 'Nuvem conectada'
      : lastTransfer
      ? (lastTransfer.action === 'import' ? 'Última importação em ' : 'Exportação solicitada em ') + dateTime.format(lastTransfer.at)
      : 'Sincronização manual');

  return (
    <div
      className="app-shell"
      data-menu-open={menuOpen}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && menuOpen && window.innerWidth <= MOBILE_BREAKPOINT) {
          setMenuOpen(false);
          menuButton.current?.focus();
        }
      }}
    >
      <GridBackground />

      <header className="app-bar">
        <div className="app-navigation">
          <button
            className="icon-button"
            ref={menuButton}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="app-menu"
            aria-label={menuOpen ? 'Recolher menu' : 'Expandir menu'}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <MenuIcon size={21} aria-hidden="true" />
          </button>
          {onGamePage && (
            <button className="icon-button" type="button" aria-label="Voltar para a biblioteca" onClick={closeGame}>
              <ArrowLeft size={20} aria-hidden="true" />
            </button>
          )}
          <div className="brand">
            <img src={logo} alt="SaveSync" width="600" height="166" />
          </div>
        </div>

        {prefs.status === 'ready' ? (
          <button
            type="button"
            className="storage-status sync-status"
            data-state="ready"
            data-cloud={session ? 'on' : 'off'}
            data-syncing={syncing}
            aria-label={`Abrir sincronização. ${syncStatus}`}
            onClick={() => navigate('sync')}
          >
            {session ? (
              <Cloud size={14} aria-hidden="true" />
            ) : (
              <RefreshCw size={14} aria-hidden="true" />
            )}
            <strong role="status">{syncStatus}</strong>
          </button>
        ) : (
          <div className="storage-status" data-state={prefs.status} role="status">
            <span aria-hidden="true" />
            {prefs.status === 'loading' ? 'Abrindo armazenamento local…' : 'Armazenamento local indisponível'}
          </div>
        )}
      </header>

      <nav className="section-nav" id="app-menu" aria-label="Seções do SaveSync">
        {NAV_SECTIONS.map((key) => {
          const Icon = SECTION_ICONS[key];
          return (
            <button
              key={key}
              type="button"
              aria-current={navSection === key ? 'page' : undefined}
              aria-label={SECTION_LABELS[key]}
              title={menuOpen ? undefined : SECTION_LABELS[key]}
              onClick={() => navigate(key)}
            >
              <Icon size={19} strokeWidth={1.7} aria-hidden="true" />
              <span>{SECTION_LABELS[key]}</span>
            </button>
          );
        })}
      </nav>

      <main className="workspace" ref={workspace}aria-labelledby={onGamePage ? 'game-page-heading' : 'page-heading'}>
        <header className="page-heading" hidden={onGamePage}>
          <h1 id="page-heading" ref={pageHeading} tabIndex={-1}>
            {section === 'library' ? 'Meus jogos' : SECTION_LABELS.settings}
          </h1>
          <p>{SECTION_DESCRIPTIONS[section]}</p>
        </header>

        {navSection === 'settings' && (
          <nav className="game-tabs settings-tabs" aria-label="Partes das configurações">
            {SETTINGS_TABS.map((key) => {
              const { label, icon: Icon } = SETTINGS_TAB_INFO[key];
              return (
                <button
                  key={key}
                  className="secondary-button"
                  type="button"
                  aria-pressed={section === key}
                  onClick={() => openSettingsTab(key)}
                >
                  <Icon size={17} aria-hidden="true" /> {label}
                </button>
              );
            })}
          </nav>
        )}

        {/* Library stays mounted while hidden so its state survives section switches. */}
        <div hidden={section !== 'library'}>
          {session && !onGamePage && (
            <NoAccountLibraryNotice
              userId={session.user.id}
              onMoved={() => {
                setLibraryKey((k) => k + 1);
                setBackupRevision((r) => r + 1);
              }}
            />
          )}
          <Library
            key={libraryKey}
            selectedId={selectedGameId}
            onSelect={setSelectedGameId}
            onClose={closeGame}
            revision={backupRevision}
            onBackupChanged={() => setBackupRevision((r) => r + 1)}
            syncedAt={lastSync}
            catalogRequest={catalogRequest}
            onCatalogRequestHandled={() => setCatalogRequest(undefined)}
          />
        </div>

        {section === 'history' && (
          <BackupHistory
            onExportLibrary={() => navigate('sync')}
            revision={backupRevision}
            onChanged={() => setBackupRevision((r) => r + 1)}
          />
        )}

        <section className="panel" aria-labelledby="settings-heading" hidden={section !== 'settings'}>
          <h2 id="settings-heading">Ao abrir o aplicativo</h2>
          {prefs.status === 'ready' && (
            <StartupPreferenceForm
              savedSection={prefs.startupSection}
              onSaved={(startup) => setPrefs({ status: 'ready', startupSection: startup })}
            />
          )}
          {prefs.status === 'loading' && <p>Carregando preferências…</p>}
          {prefs.status === 'error' && (
            <div className="settings-form">
              <p role="alert">{prefs.message}</p>
              <button
                className="primary-button"
                type="button"
                onClick={() => {
                  setPrefs({ status: 'loading' });
                  setPrefsReload((n) => n + 1);
                }}
              >
                Tentar novamente
              </button>
            </div>
          )}
          <AccentPicker />
          <button type="button" className="secondary-button mt-4" onClick={() => navigate('sync')}>
            <RefreshCw size={17} aria-hidden="true" /> Transferir biblioteca
          </button>
        </section>

        {section === 'catalog' && (
          <CatalogDiscovery
            embedded
            disabled={false}
            onChoose={(game) => {
              // Picking a game opens its registration, filled in, in the library.
              setCatalogRequest(game);
              navigate('library');
            }}
          />
        )}

        <div hidden={section !== 'sync'}>
          <CloudPanel
            cloud={cloud}
            syncing={syncing}
            lastSync={lastSync}
            lastResult={syncResult}
            syncError={syncError}
            onSync={() => void runSync()}
          />
          <TransferPanel
            onActivity={setActivity}
            onTransferred={recordTransfer}
            onImported={() => setLibraryKey((k) => k + 1)}
          />
        </div>
      </main>

      <footer className="app-version">v{APP_VERSION}</footer>
    </div>
  );
}
