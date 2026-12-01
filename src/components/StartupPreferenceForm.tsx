import { useState, type FormEvent } from 'react';
import { SECTIONS, SECTION_LABELS, saveStartupSection, storageErrorMessage, type Section } from '../lib/preferences';

interface StartupPreferenceFormProps {
  savedSection: Section;
  onSaved: (section: Section) => void;
}

export function StartupPreferenceForm({ savedSection, onSaved }: StartupPreferenceFormProps) {
  const [section, setSection] = useState(savedSection);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; message: string }>();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving || section === savedSection) return;
    setSaving(true);
    setFeedback(undefined);
    try {
      await saveStartupSection(section);
      onSaved(section);
      setFeedback({ error: false, message: 'Preferência salva.' });
    } catch (error) {
      setFeedback({ error: true, message: storageErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="settings-form" onSubmit={submit}>
      <label htmlFor="startup-section">Seção inicial</label>
      <p id="startup-help">Escolha qual seção aparece quando você abre o SaveSync.</p>
      <div className="form-controls">
        <select
          id="startup-section"
          aria-describedby="startup-help"
          value={section}
          disabled={saving}
          onChange={(e) => {
            setSection(e.currentTarget.value as Section);
            setFeedback(undefined);
          }}
        >
          {SECTIONS.map((s) => (
            <option key={s} value={s}>
              {SECTION_LABELS[s]}
            </option>
          ))}
        </select>
        <button className="primary-button" disabled={saving || section === savedSection} type="submit">
          {saving ? 'Salvando…' : 'Salvar preferência'}
        </button>
      </div>
      {feedback && <p role={feedback.error ? 'alert' : 'status'}>{feedback.message}</p>}
    </form>
  );
}
