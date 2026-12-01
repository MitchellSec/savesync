import { useId, useState, type ReactNode } from 'react';
import { ChevronDown, Lightbulb } from 'lucide-react';

/**
 * A "Sugestões" button shown where the player is about to pick their save. The catalog's save
 * paths stay folded away until they ask for them.
 */
export function SaveSuggestions({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="save-suggestions">
      <button
        className="secondary-button"
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
      >
        <Lightbulb size={17} aria-hidden="true" /> Sugestões
        <ChevronDown size={16} aria-hidden="true" className="save-suggestions-chevron" />
      </button>
      <div id={id} hidden={!open}>
        {children}
      </div>
    </div>
  );
}
