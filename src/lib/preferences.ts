import { withStore } from './db';

export type Section = 'library' | 'history' | 'sync' | 'catalog' | 'settings';

export const SECTION_LABELS: Record<Section, string> = {
  library: 'Biblioteca',
  history: 'Backups',
  sync: 'Sincronização',
  catalog: 'Catálogo',
  settings: 'Configurações',
};

export const SECTIONS: Section[] = ['library', 'history', 'sync', 'catalog', 'settings'];
export const DEFAULT_SECTION: Section = 'library';

export interface TransferRecord {
  action: 'import' | 'export';
  at: number;
}

export async function loadStartupSection(): Promise<Section> {
  const saved = await withStore('preferences', 'readonly', (s) => s.get('startupSection') as IDBRequest<string | undefined>);
  return saved && Object.hasOwn(SECTION_LABELS, saved) ? (saved as Section) : DEFAULT_SECTION;
}

export async function saveStartupSection(section: Section): Promise<void> {
  await withStore('preferences', 'readwrite', (s) => s.put(section, 'startupSection'));
}

export function loadLastTransfer(): Promise<TransferRecord | undefined> {
  return withStore('preferences', 'readonly', (s) => s.get('lastTransfer') as IDBRequest<TransferRecord | undefined>);
}

export async function saveLastTransfer(record: TransferRecord): Promise<void> {
  await withStore('preferences', 'readwrite', (s) => s.put(record, 'lastTransfer'));
}

export function storageErrorMessage(error: unknown): string {
  switch (error) {
    case 'native-app-required':
      return 'Abra o aplicativo desktop para acessar as preferências locais.';
    case 'unsupported-schema':
      return 'Abra o SaveSync com uma versão compatível com este banco local.';
    case 'invalid-game-name':
      return 'Informe um nome de jogo com até 100 caracteres.';
    case 'invalid-directory':
      return 'Selecione uma pasta de saves existente. Use uma pasta específica do jogo.';
    case 'invalid-installation-folder':
      return 'Escolha uma pasta de instalação acessível ou uma subpasta que reúna seus jogos.';
    case 'directory-registered':
      return 'Esta pasta já está vinculada a um jogo.';
    default:
      return 'Não foi possível acessar o armazenamento local. Tente novamente.';
  }
}
