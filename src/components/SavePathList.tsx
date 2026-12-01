import { useState } from 'react';

/** List of save-path hints with a copy button each (copies a Windows-style path). */
export function SavePathList({ locations }: { locations: { hint: string }[] }) {
  const [message, setMessage] = useState('');

  async function copy(hint: string) {
    try {
      const path = hint.replace(/ \([^()]*\)$/, '').replaceAll('/', '\\');
      await navigator.clipboard.writeText(path);
      setMessage('Caminho copiado.');
    } catch {
      setMessage('Selecione o texto do caminho para copiar manualmente.');
    }
  }

  return (
    <>
      <ul className="registration-paths save-paths">
        {locations.map(({ hint }) => (
          <li key={hint}>
            <code>{hint}</code>
            <button
              className="secondary-button"
              type="button"
              aria-label={`Copiar caminho ${hint}`}
              onClick={() => void copy(hint)}
            >
              Copiar caminho
            </button>
          </li>
        ))}
      </ul>
      <p role="status" className="path-message">
        {message}
      </p>
    </>
  );
}
