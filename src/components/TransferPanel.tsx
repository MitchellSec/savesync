import { useRef, useState, type ChangeEvent } from 'react';
import { Download, Upload } from 'lucide-react';
import { downloadBlob } from '../lib/backups';
import type { TransferRecord } from '../lib/preferences';
import {
  exportLibrary,
  importLibrary,
  readLibraryFile,
  transferErrorMessage,
  type ImportTotals,
  type ParsedLibrary,
} from '../lib/transfer';

interface TransferPanelProps {
  onImported: () => void;
  /** Status text for the header badge while a transfer runs (undefined when idle). */
  onActivity: (text?: string) => void;
  onTransferred: (record: TransferRecord) => void;
}

export function TransferPanel({ onImported, onActivity, onTransferred }: TransferPanelProps) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<'export' | 'verify' | 'import'>();
  const [preview, setPreview] = useState<{ fileName: string; library: ParsedLibrary; totals: ImportTotals }>();
  const [feedback, setFeedback] = useState<{ error: boolean; text: string }>();

  async function runExport() {
    setBusy('export');
    onActivity('Exportando biblioteca');
    setFeedback(undefined);
    try {
      downloadBlob(await exportLibrary(), `SaveSync-biblioteca-${new Date().toISOString().slice(0, 10)}.savesync`);
      onTransferred({ action: 'export', at: Date.now() });
      setFeedback({ error: false, text: 'Download solicitado. Guarde o arquivo para importar em outro navegador.' });
    } catch (error) {
      setFeedback({ error: true, text: transferErrorMessage(error) });
    } finally {
      setBusy(undefined);
      onActivity();
    }
  }

  async function verify(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    setBusy('verify');
    onActivity('Verificando arquivo');
    setFeedback(undefined);
    setPreview(undefined);
    try {
      const library = await readLibraryFile(file);
      setPreview({ fileName: file.name, library, totals: await importLibrary(library) });
    } catch (error) {
      setFeedback({ error: true, text: transferErrorMessage(error) });
    } finally {
      setBusy(undefined);
      onActivity();
    }
  }

  async function confirmImport() {
    if (!preview) return;
    setBusy('import');
    onActivity('Importando biblioteca');
    try {
      const totals = await importLibrary(preview.library, true);
      setPreview(undefined);
      onImported();
      onTransferred({ action: 'import', at: Date.now() });
      setFeedback({
        error: false,
        text: `Importação concluída. Jogos adicionados: ${totals.games}. Backups adicionados: ${totals.backups}.`,
      });
    } catch (error) {
      setFeedback({ error: true, text: transferErrorMessage(error) });
    } finally {
      setBusy(undefined);
      onActivity();
    }
  }

  return (
    <section className="panel transfer-panel" aria-labelledby="transfer-heading">
      <h2 id="transfer-heading">Transferir biblioteca</h2>
      <p>Leve seus jogos, capas e backups, incluindo a lixeira, para outro navegador com um arquivo .savesync.</p>
      <p>O arquivo contém seus saves. Guarde-o em um local de confiança.</p>
      <input ref={input} hidden type="file" accept=".savesync,application/octet-stream" onChange={(e) => void verify(e)} />
      <div className="form-controls">
        <button className="primary-button" type="button" disabled={!!busy} onClick={() => void runExport()}>
          <Download size={17} aria-hidden="true" />
          {busy === 'export' ? 'Preparando arquivo…' : 'Exportar biblioteca'}
        </button>
        <button className="secondary-button" type="button" disabled={!!busy} onClick={() => input.current?.click()}>
          <Upload size={17} aria-hidden="true" />
          {busy === 'verify' ? 'Verificando arquivo…' : 'Importar biblioteca'}
        </button>
      </div>

      {preview && (
        <section className="catalog-details" aria-label="Prévia da importação">
          <h3>Prévia da importação</h3>
          <p className="transfer-filename">{preview.fileName}</p>
          <ul className="registration-paths">
            <li>Jogos a adicionar: {preview.totals.games}</li>
            <li>
              Backups a adicionar: {preview.totals.backups} ({preview.totals.trashed} na lixeira)
            </li>
            <li>Registros já existentes: {preview.totals.skipped}</li>
          </ul>
          <p>Os dados atuais são preservados. Se quiser registrar uma pasta neste aparelho, selecione-a novamente.</p>
          <div className="form-controls">
            <button
              className="primary-button"
              type="button"
              disabled={!!busy || preview.totals.games + preview.totals.backups === 0}
              onClick={() => void confirmImport()}
            >
              {busy === 'import' ? 'Importando…' : 'Confirmar importação'}
            </button>
            <button
              className="secondary-button"
              type="button"
              disabled={!!busy}
              onClick={() => {
                setPreview(undefined);
                setFeedback(undefined);
              }}
            >
              Cancelar
            </button>
          </div>
        </section>
      )}

      {feedback && (
        <p className="backup-feedback" role={feedback.error ? 'alert' : 'status'}>
          {feedback.text}
        </p>
      )}
    </section>
  );
}
