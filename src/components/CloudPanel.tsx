import { Cloud, LogOut, RefreshCw } from 'lucide-react';
import { signOut, type CloudSession, type SyncResult } from '../lib/cloud';

const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

interface CloudPanelProps {
  cloud: CloudSession;
  syncing: boolean;
  lastSync?: number;
  lastResult?: SyncResult;
  syncError?: string;
  onSync: () => void;
}

function summary(r: SyncResult): string {
  const parts = [
    r.uploaded && `${r.uploaded} enviado(s)`,
    r.downloaded && `${r.downloaded} baixado(s)`,
    r.updated && `${r.updated} atualizado(s)`,
    r.deleted && `${r.deleted} removido(s)`,
  ].filter(Boolean);
  const text = parts.length ? `Sincronizado: ${parts.join(', ')}.` : 'Tudo em dia com a nuvem.';
  return r.tooLarge ? `${text} ${r.tooLarge} cópia(s) acima de 50 MB ficaram só neste aparelho.` : text;
}

export function CloudPanel({ cloud, syncing, lastSync, lastResult, syncError, onSync }: CloudPanelProps) {
  // Sign-in is required to reach this panel; the login screen handles every other state.
  if (cloud.status === 'signed-in') {
    const user = cloud.session.user;
    const name = (user.user_metadata?.full_name as string | undefined) ?? user.email ?? 'Sua conta';
    return (
      <section className="panel cloud-panel" aria-labelledby="cloud-heading">
        <h2 id="cloud-heading">Conta na nuvem</h2>
        <div className="cloud-account">
          <Cloud size={20} aria-hidden="true" />
          <div>
            <strong>{name}</strong>
            {user.email && name !== user.email && <span>{user.email}</span>}
          </div>
        </div>
        <p>
          Seus jogos, capas e backups (até 50 MB cada) ficam guardados na sua conta. Entre com a mesma conta em outro PC
          para restaurar tudo.
        </p>
        <p className="cloud-last" role="status">
          {syncing ? 'Sincronizando…' : lastSync ? `Última sincronização: ${dateTime.format(lastSync)}` : 'Ainda não sincronizado neste aparelho.'}
        </p>
        <div className="form-controls">
          <button className="primary-button" type="button" disabled={syncing} onClick={onSync}>
            <RefreshCw size={17} aria-hidden="true" className={syncing ? 'spin' : undefined} />
            {syncing ? 'Sincronizando…' : 'Sincronizar agora'}
          </button>
          <button className="secondary-button" type="button" disabled={syncing} onClick={() => void signOut()}>
            <LogOut size={17} aria-hidden="true" />
            Sair
          </button>
        </div>
        {syncError ? (
          <p className="backup-feedback" role="alert">
            {syncError}
          </p>
        ) : (
          lastResult && !syncing && <p className="backup-feedback">{summary(lastResult)}</p>
        )}
      </section>
    );
  }

  return null;
}
