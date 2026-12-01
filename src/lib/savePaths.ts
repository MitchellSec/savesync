// Matches a folder the user picked against the catalog's save-path hints
// (e.g. "%APPDATA%/StardewValley/Saves") to find the real save subfolder.

function normalizeSegment(segment: string): string {
  return segment.normalize('NFKC').replace(/[‘’]/g, "'").toLocaleLowerCase('pt-BR');
}

/** Folder names too generic to identify a game on their own. */
const GENERIC_FOLDERS = new Set([
  'saves', 'save', 'save00', 'savegames', 'gamesaves', 'story', 'profiles', 'players', 'players2',
  'saved', 'userdata', 'remote', 'savegame', 'savedata', 'storage', 'settings',
]);
const PROFILE_PLACEHOLDER = '<id do perfil>';

interface HintPattern {
  installRelative: boolean;
  matchers: ((segment: string) => boolean)[];
  segments: string[];
}

function parseHint(hint: string): HintPattern | undefined {
  const installRelative = /^Pasta do jogo\//i.test(hint);
  if (/^Pasta da instância\//i.test(hint)) return;
  const segments = hint
    .replace(/^(%[A-Z]+%|Documentos|Pasta d[aeo] [^/]+|[A-Z]:)\//i, '')
    .replace(/ \([^()]*\)$/, '')
    .split('/')
    .map(normalizeSegment);

  const invalid = segments.some((s) => !s || s === '.' || s === '..');
  const distinctive = segments.some((s) => !(!s || GENERIC_FOLDERS.has(s) || s === PROFILE_PLACEHOLDER || s.includes('*')));
  if (invalid || !distinctive) return;

  return {
    installRelative,
    segments,
    matchers: segments.map((segment) => {
      if (segment === PROFILE_PLACEHOLDER) return (s: string) => /^[\w{}-]{1,128}$/.test(s);
      if (!segment.includes('*')) return (s: string) => segment === s;
      const pattern = new RegExp(
        '^' + segment.split('*').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$',
      );
      return (s: string) => pattern.test(s);
    }),
  };
}

export function isMatchableHint(hint: string): boolean {
  return !!parseHint(hint);
}

/** Returns the relative folder paths inside the selection that match one of the hints. */
export function findSaveFolders(files: FileList | File[], hints: string[]): string[] {
  const patterns = hints.flatMap((hint) => {
    const p = parseHint(hint);
    return p ? [p] : [];
  });
  const found = new Set<string>();

  for (const file of Array.from(files)) {
    const parts = file.webkitRelativePath.split('/');
    if (parts.length < 2 || parts.some((p) => !p || p === '.' || p === '..')) continue;
    const normalized = parts.map(normalizeSegment);

    for (const { installRelative, matchers, segments } of patterns) {
      for (let end = installRelative ? 2 : 1; end <= normalized.length; end++) {
        const start = end - matchers.length;
        // Full hint matches inside the selection.
        const fullMatch =
          start >= 0 && (!installRelative || start === 1) && matchers.every((m, i) => m(normalized[start + i]));
        // The selection starts partway through the hint (user picked a deeper folder).
        const tailMatch =
          start < 0 &&
          !installRelative &&
          !GENERIC_FOLDERS.has(normalized[0]) &&
          segments[-start] === normalized[0] &&
          matchers.slice(-end).every((m, i) => m(normalized[i]));
        if (fullMatch || tailMatch) {
          found.add(parts.slice(0, Math.min(end, parts.length - 1)).join('/'));
          break;
        }
      }
    }
  }
  return [...found].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}
