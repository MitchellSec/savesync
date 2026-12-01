import { useEffect, useState } from 'react';
import { Gamepad2 } from 'lucide-react';

const BUNDLED_COVERS = import.meta.glob<string>('../assets/covers/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});

function catalogCoverUrl(catalogId: string): string | undefined {
  if (/^steam-\d+$/.test(catalogId)) return `/covers/gallery/${catalogId}.webp`;
  return BUNDLED_COVERS[`../assets/covers/${catalogId}.webp`];
}

interface GameArtProps {
  catalogId?: string;
  /** Custom cover uploaded by the user; wins over the catalog cover. */
  cover?: Blob;
}

export function GameArt({ catalogId, cover }: GameArtProps) {
  const [objectUrl, setObjectUrl] = useState<{ blob: Blob; url: string }>();
  const [failedSrc, setFailedSrc] = useState<string>();

  useEffect(() => {
    if (!cover) {
      setObjectUrl(undefined);
      return;
    }
    const url = URL.createObjectURL(cover);
    setObjectUrl({ blob: cover, url });
    return () => URL.revokeObjectURL(url);
  }, [cover]);

  const src = cover ? (objectUrl?.blob === cover ? objectUrl.url : undefined) : catalogId && catalogCoverUrl(catalogId);

  return (
    <span className="game-art" aria-hidden="true">
      {src && src !== failedSrc ? (
        <img
          src={src}
          alt=""
          width={280}
          height={420}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <Gamepad2 size={42} strokeWidth={1.3} />
      )}
    </span>
  );
}
