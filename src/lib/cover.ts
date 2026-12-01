const COVER_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const COVER_SIZE_LIMIT = 12 * 1024 * 1024;
const COVER_WIDTH = 280;
const COVER_HEIGHT = 420;

/** Crops an uploaded image to a 280×420 WebP cover. */
export async function prepareCover(file: File): Promise<Blob> {
  if (!COVER_TYPES.has(file.type)) throw 'cover-type';
  if (file.size > COVER_SIZE_LIMIT) throw 'cover-size';
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const { naturalWidth: w, naturalHeight: h } = image;
    if (!w || !h || w * h > 40_000_000) throw 'cover-size';

    const canvas = document.createElement('canvas');
    canvas.width = COVER_WIDTH;
    canvas.height = COVER_HEIGHT;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw 'cover-decode';
    ctx.fillStyle = '#171717';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const scale = Math.max(canvas.width / w, canvas.height / h);
    const dw = w * scale;
    const dh = h * scale;
    ctx.drawImage(image, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject('cover-decode')), 'image/webp', 0.8);
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function coverErrorMessage(error: unknown): string {
  if (error === 'cover-type') return 'Escolha uma imagem JPG, PNG ou WebP.';
  if (error === 'cover-size') return 'Use uma imagem de até 12 MB e 40 megapixels.';
  return 'Não foi possível usar essa imagem como capa.';
}
