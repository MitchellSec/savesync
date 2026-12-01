import { Plus } from 'lucide-react';

const COVERS = Object.values(
  import.meta.glob<string>('../assets/covers/*.webp', { eager: true, import: 'default', query: '?url' }),
);
/** Enough tiles to fill the tilted wall at any width (7 columns, 6 rows). */
const WALL = Array.from({ length: 42 }, (_, i) => COVERS[(i * 5 + Math.floor(i / 7)) % COVERS.length]);

/**
 * The library before the first game: a tilted wall of game covers fading in from the right,
 * behind the promise and the first action. The wall drifts slowly; it holds still under
 * reduced motion. Decorative covers (aria-hidden); the text carries the message.
 */
export function EmptyLibraryHero({ onRegister }: { onRegister: () => void }) {
  return (
    <section className="panel empty-hero" aria-labelledby="first-game-heading">
      <div className="empty-hero-wall" aria-hidden="true">
        {WALL.map((src, i) => (
          <img key={i} src={src} alt="" loading="lazy" decoding="async" />
        ))}
      </div>
      <div className="empty-hero-copy">
        <h2 id="first-game-heading">Seus saves merecem um backup.</h2>
        <p>Formatou o PC, trocou de máquina ou reinstalou o jogo? Com o SaveSync seu progresso continua salvo.</p>
        <button className="primary-button" type="button" onClick={onRegister}>
          <Plus size={18} aria-hidden="true" /> Cadastrar primeiro jogo
        </button>
      </div>
    </section>
  );
}
