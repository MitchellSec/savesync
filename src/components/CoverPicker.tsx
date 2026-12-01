import { useRef, useState, type ChangeEvent } from 'react';
import { ImagePlus } from 'lucide-react';
import { coverErrorMessage, prepareCover } from '../lib/cover';
import { GameArt } from './GameArt';

interface CoverPickerProps {
  cover?: Blob;
  disabled?: boolean;
  onChange: (cover: Blob | null) => unknown;
  onBusy?: (busy: boolean) => void;
}

export function CoverPicker({ cover, disabled, onChange, onBusy }: CoverPickerProps) {
  const input = useRef<HTMLInputElement>(null);
  const [preparing, setPreparing] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; text: string }>();

  async function apply(file: File | null) {
    setPreparing(true);
    onBusy?.(true);
    setFeedback(undefined);
    try {
      await onChange(file ? await prepareCover(file) : null);
      setFeedback({ error: false, text: file ? 'Capa selecionada.' : 'Capa removida.' });
    } catch (error) {
      setFeedback({ error: true, text: coverErrorMessage(error) });
    } finally {
      setPreparing(false);
      onBusy?.(false);
    }
  }

  function onPicked(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (file) void apply(file);
  }

  return (
    <div className="cover-picker">
      {cover && <GameArt cover={cover} />}
      <div>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Arquivo de capa" hidden onChange={onPicked} />
        <div className="cover-actions">
          <button className="secondary-button" type="button" disabled={disabled || preparing} onClick={() => input.current?.click()}>
            <ImagePlus size={17} aria-hidden="true" />
            {preparing ? 'Preparando imagem…' : cover ? 'Trocar capa' : 'Adicionar capa'}
          </button>
          {cover && (
            <button className="secondary-button" type="button" disabled={disabled || preparing} onClick={() => void apply(null)}>
              Remover capa personalizada
            </button>
          )}
        </div>
        {feedback && <p role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
      </div>
    </div>
  );
}
