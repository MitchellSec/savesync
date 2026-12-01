import { useRef, useState } from 'react';
import { FolderOpen } from 'lucide-react';
import type { CatalogGame } from '../lib/catalog';
import { findSaveFolders, isMatchableHint } from '../lib/savePaths';
import { SavePathList } from './SavePathList';

export interface DetectedFolder {
  path: string;
  files: File[];
}

interface CatalogSavePathsProps {
  game: CatalogGame;
  disabled: boolean;
  onUseFolder: (folder: DetectedFolder) => void;
}

/** Windows save paths for a catalog game, plus "check a folder" to locate the save subfolder. */
export function CatalogSavePaths({ game, disabled, onUseFolder }: CatalogSavePathsProps) {
  const input = useRef<HTMLInputElement>(null);
  const [scan, setScan] = useState<{ paths: string[]; files: File[] }>();
  const locations = game.windows?.locations;
  const canScan = 'webkitdirectory' in HTMLInputElement.prototype && locations?.some(({ hint }) => isMatchableHint(hint));

  return (
    <section className="catalog-details" aria-label={`Pastas de saves de ${game.name}`}>
      <h3 className="catalog-paths-label">
        <FolderOpen size={17} aria-hidden="true" /> Saves no Windows · {game.name}
      </h3>
      {locations?.length ? (
        <>
          <SavePathList locations={locations} />
          {canScan && (
            <>
              <p>
                Escolha a pasta acima do caminho sugerido. Para caminhos começando com “Pasta do jogo”, selecione a pasta de
                instalação.
              </p>
              <button className="secondary-button" type="button" disabled={disabled} onClick={() => input.current?.click()}>
                Verificar pasta de saves
              </button>
              <input
                type="file"
                hidden
                ref={input}
                webkitdirectory=""
                onChange={(e) => {
                  const target = e.currentTarget;
                  if (target.files?.length) {
                    const paths = findSaveFolders(target.files, locations.map(({ hint }) => hint));
                    const files = Array.from(target.files).filter((f) =>
                      paths.some((p) => f.webkitRelativePath.startsWith(p + '/')),
                    );
                    setScan({ paths, files });
                  }
                  target.value = '';
                }}
              />
              {scan && (
                <div>
                  {scan.paths.length ? (
                    <>
                      <p role="status">Pasta compatível encontrada na seleção.</p>
                      <p>Ao usar a pasta, o SaveSync cadastra o jogo e cria o backup.</p>
                      <ul className="registration-paths save-paths">
                        {scan.paths.map((path) => (
                          <li key={path}>
                            <code>{path}</code>
                            <button
                              className="secondary-button"
                              type="button"
                              disabled={disabled}
                              aria-label={`Usar esta pasta no backup: ${path}`}
                              onClick={() =>
                                onUseFolder({ path, files: scan.files.filter((f) => f.webkitRelativePath.startsWith(path + '/')) })
                              }
                            >
                              Usar esta pasta no backup
                            </button>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p role="status">Nenhuma pasta compatível com o caminho do catálogo na seleção.</p>
                  )}
                </div>
              )}
            </>
          )}
        </>
      ) : (
        <p>{game.saveNote ?? 'O catálogo ainda não tem um caminho de save para este jogo.'}</p>
      )}
      <a href={game.source} className="catalog-source" target="_blank" rel="noreferrer">
        Consultar fonte
      </a>
    </section>
  );
}
