import { useState } from 'react';
import { Check } from 'lucide-react';
import { ACCENTS, loadAccent, saveAccent } from '../lib/theme';

export function AccentPicker() {
  const [current, setCurrent] = useState(loadAccent);
  return (
    <fieldset className="accent-picker">
      <legend>Cor de destaque</legend>
      <p id="accent-help">Muda a cor do botão principal e do sinal de nuvem sincronizada. Vale só para este navegador.</p>
      <div className="accent-options" role="radiogroup" aria-describedby="accent-help">
        {ACCENTS.map((accent) => {
          const checked = accent.id === current;
          return (
            <label key={accent.id} className="accent-option" data-checked={checked}>
              <input
                type="radio"
                name="accent"
                value={accent.id}
                checked={checked}
                onChange={() => {
                  saveAccent(accent.id);
                  setCurrent(accent.id);
                }}
              />
              <span className="accent-swatch" style={{ background: accent.color }} aria-hidden="true">
                {checked && <Check size={15} strokeWidth={3} />}
              </span>
              <span>{accent.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
