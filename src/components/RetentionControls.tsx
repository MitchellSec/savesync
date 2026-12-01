import { useEffect, useState, type FormEvent } from 'react';
import { backupErrorMessage, loadRetention, saveRetention } from '../lib/backups';

/** "Retenção de backups": how many active copies to keep per game. */
export function RetentionControls({ gameId }: { gameId: string }) {
  const [value, setValue] = useState('');
  const [saved, setSaved] = useState<number | null>();
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; text: string }>();

  useEffect(() => {
    let active = true;
    loadRetention(gameId)
      .then((keep) => {
        if (!active) return;
        setSaved(keep);
        setValue(keep === null ? '' : String(keep));
      })
      .catch((error) => {
        if (active) setFeedback({ error: true, text: backupErrorMessage(error) });
      });
    return () => {
      active = false;
    };
  }, [gameId]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFeedback(undefined);
    try {
      const keep = value === '' ? null : Number(value);
      await saveRetention(gameId, keep);
      setSaved(keep);
      setFeedback({ error: false, text: 'Retenção salva.' });
    } catch (error) {
      setFeedback({ error: true, text: backupErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  }

  const unchanged = value === (saved === null ? '' : String(saved));

  return (
    <details className="retention-controls">
      <summary>Retenção de backups</summary>
      <form className="settings-form" onSubmit={submit}>
        <label htmlFor="keep-backups">Quantidade de cópias ativas</label>
        <p id="retention-help">
          Deixe vazio para manter todas. Após o próximo backup, as cópias mais antigas vão para a lixeira.
        </p>
        <input
          id="keep-backups"
          type="number"
          min={1}
          max={250}
          inputMode="numeric"
          placeholder="Sem limite"
          aria-describedby="retention-help"
          disabled={saved === undefined || saving}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button className="secondary-button mt-3" type="submit" disabled={saved === undefined || saving || unchanged}>
          Salvar retenção
        </button>
        {feedback && <p role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
      </form>
    </details>
  );
}
