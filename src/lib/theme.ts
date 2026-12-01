// Accent color chosen in Settings. Saved in localStorage so it applies before the first paint.

export interface Accent {
  id: string;
  label: string;
  color: string;
}

export const ACCENTS: Accent[] = [
  { id: 'brand', label: 'Verde SaveSync', color: '#a6ff00' },
  { id: 'neon', label: 'Verde claro', color: '#d1fb75' },
  { id: 'cyan', label: 'Ciano', color: '#6ee7f9' },
  { id: 'amber', label: 'Âmbar', color: '#fbbf4a' },
  { id: 'pink', label: 'Rosa', color: '#ff8fc7' },
  { id: 'violet', label: 'Violeta', color: '#b9a5ff' },
];

export const DEFAULT_ACCENT = 'brand';
const KEY = 'savesync:accent';

export function loadAccent(): string {
  try {
    const saved = localStorage.getItem(KEY);
    return ACCENTS.some((a) => a.id === saved) ? saved! : DEFAULT_ACCENT;
  } catch {
    return DEFAULT_ACCENT;
  }
}

export function applyAccent(id: string): void {
  const accent = ACCENTS.find((a) => a.id === id) ?? ACCENTS[0];
  const root = document.documentElement.style;
  root.setProperty('--accent', accent.color);
  root.setProperty('--accent-hover', `color-mix(in oklab, ${accent.color}, white 30%)`);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#000000');
}

export function saveAccent(id: string): void {
  applyAccent(id);
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* private mode: applies for this visit only */
  }
}
