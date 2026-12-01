import { useEffect, useState } from 'react';
import { HardDriveUpload } from 'lucide-react';
import { countNoAccountGames, moveNoAccountLibraryTo } from '../lib/db';

interface Props {
  userId: string;
  /** Called after the games moved into this account, so the library reloads and syncs. */
  onMoved: () => void;
}

/**
 * Games saved in this browser before signing in stay out of every account until the player asks.
 * This keeps one person's saves from landing in the account of whoever signs in next on the same PC.
 */
export function NoAccountLibraryNotice({ userId, onMoved }: Props) {
  const [count, setCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    countNoAccountGames()
      .then((n) => active && setCount(n))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [userId]);

  if (!count) return null;

  async function move() {
    setBusy(true);
    setError(undefined);
    try {
      await moveNoAccountLibraryTo(userId);
      setCount(0);
      onMoved();
    } catch {
      setError('Não foi possível trazer os jogos. Tente de novo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel no-account-notice" aria-labelledby="no-account-heading">
      <HardDriveUpload size={22} aria-hidden="true" />
      <div>
        <h2 id="no-account-heading">
          {count === 1 ? '1 jogo salvo neste navegador antes do login' : `${count} jogos salvos neste navegador antes do login`}
        </h2>
        <p>São saves de antes do login obrigatório. Se forem seus, traga-os para esta conta para sincronizar com seus outros PCs.</p>
        {error && <p role="alert">{error}</p>}
      </div>
      <button className="primary-button" type="button" disabled={busy} onClick={() => void move()}>
        {busy ? 'Trazendo…' : 'Trazer para minha conta'}
      </button>
    </section>
  );
}
