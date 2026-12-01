import { useEffect, useRef } from 'react';

const WORD = 'SaveSync';
/** One read of the word: the scan line crosses it, the read part turns to the accent. */
const SWEEP = 6500;
/** The fully read word holds, then fades back to white before the next read. */
const HOLD = 1400;
const FADE = 900;
/** Where the scan line rests under reduced motion (and in the first frame before fonts load). */
const STILL_AT = 0.62;
/** Space below the letters for the baseline ticks, in CSS pixels. */
const TICKS = 22;

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * The SaveSync name set as a barcode: the letters are drawn, then only thin vertical slices of
 * them are kept (fixed seed, so the code is the same on every visit). A white scan line reads the
 * word from left to right and the part it has read turns to the accent, the colour that means
 * "safe in the cloud". The canvas fits the word to its own width. Decorative: the page heading
 * and the logo carry the name for screen readers. Holds one still frame under reduced motion and
 * pauses while the tab is hidden.
 */
export function BarcodeWordmark() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const white = document.createElement('canvas');
    const lit = document.createElement('canvas');
    let width = 0;
    let height = 0;
    let dpr = 1;
    let top = 0;
    let base = 0;
    let frame = 0;
    let start = 0;
    let ready = false;
    let cancelled = false;

    function layout() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas!.clientWidth;
      if (!width) return;

      // Fit the word to the full width, then size the canvas to the word.
      const probe = white.getContext('2d')!;
      probe.font = '800 100px "Azeret Mono"';
      const m = probe.measureText(WORD);
      const size = (width / m.width) * 100;
      const ascent = (m.actualBoundingBoxAscent / 100) * size;
      const descent = (m.actualBoundingBoxDescent / 100) * size;
      top = 2;
      base = top + ascent;
      height = Math.ceil(base + Math.max(descent, TICKS) + 4);
      canvas!.style.height = `${height}px`;

      for (const c of [canvas!, white, lit]) {
        c.width = Math.round(width * dpr);
        c.height = Math.round(height * dpr);
      }

      // The word, solid, on a scratch canvas.
      const word = document.createElement('canvas');
      word.width = canvas!.width;
      word.height = canvas!.height;
      const w = word.getContext('2d')!;
      w.setTransform(dpr, 0, 0, dpr, 0, 0);
      w.font = `800 ${size}px "Azeret Mono"`;
      w.fillStyle = '#fff';
      w.fillText(WORD, -m.actualBoundingBoxLeft / 100 * size, base);

      // Keep only seeded vertical slices: the barcode.
      const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#a6ff00';
      const rand = seeded(7);
      const wc = white.getContext('2d')!;
      const lc = lit.getContext('2d')!;
      wc.clearRect(0, 0, white.width, white.height);
      lc.clearRect(0, 0, lit.width, lit.height);
      for (let x = 0; x < width; ) {
        const bw = 1 + Math.floor(rand() * 4);
        const sx = Math.round(x * dpr);
        const sw = Math.max(1, Math.round(bw * dpr));
        wc.drawImage(word, sx, 0, sw, word.height, sx, 0, sw, word.height);
        x += bw + 1 + rand() * 4;
      }
      lc.drawImage(white, 0, 0);
      lc.globalCompositeOperation = 'source-atop';
      lc.fillStyle = accent;
      lc.fillRect(0, 0, lit.width, lit.height);
      lc.globalCompositeOperation = 'source-over';

      // Baseline ticks under the word belong to the white layer only.
      wc.setTransform(dpr, 0, 0, dpr, 0, 0);
      wc.fillStyle = 'rgb(255 255 255 / 0.35)';
      for (let i = 0, x = 0; x < width; i++, x += 6) wc.fillRect(x, base + 10, 1, i % 5 === 0 ? 12 : 6);
      wc.setTransform(1, 0, 0, 1, 0, 0);
      ready = true;
    }

    /** Draws the word read up to `p` (0..1), with the read part at `glow` strength. */
    function paint(p: number, glow: number, line: boolean) {
      ctx!.setTransform(1, 0, 0, 1, 0, 0);
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      ctx!.drawImage(white, 0, 0);
      const cut = Math.round(p * width * dpr);
      if (cut > 0 && glow > 0) {
        ctx!.globalAlpha = glow;
        ctx!.drawImage(lit, 0, 0, cut, lit.height, 0, 0, cut, lit.height);
        ctx!.globalAlpha = 1;
      }
      if (line) {
        ctx!.fillStyle = '#fff';
        ctx!.fillRect(Math.min(cut, canvas!.width - 2 * dpr), 0, Math.max(1, Math.round(1.5 * dpr)), canvas!.height);
      }
    }

    function tick(now: number) {
      // A frame's timestamp can predate `start` by a few ms; never read the word backwards.
      const t = Math.max(0, now - start);
      if (t < SWEEP) paint(easeInOut(t / SWEEP), 1, true);
      else if (t < SWEEP + HOLD) paint(1, 1, false);
      else if (t < SWEEP + HOLD + FADE) paint(1, 1 - (t - SWEEP - HOLD) / FADE, false);
      else start = now;
      frame = requestAnimationFrame(tick);
    }

    function run() {
      cancelAnimationFrame(frame);
      if (!ready) return;
      if (reduced.matches || document.hidden) {
        paint(STILL_AT, 1, true);
        return;
      }
      start = performance.now();
      frame = requestAnimationFrame(tick);
    }

    const redo = () => {
      layout();
      run();
    };
    document.fonts.load('800 100px "Azeret Mono"').finally(() => {
      if (!cancelled) redo();
    });
    const observer = new ResizeObserver(() => {
      if (canvas.clientWidth !== width) redo();
    });
    observer.observe(canvas);
    document.addEventListener('visibilitychange', run);
    reduced.addEventListener('change', run);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener('visibilitychange', run);
      reduced.removeEventListener('change', run);
    };
  }, []);

  return <canvas ref={ref} className="login-wordmark" aria-hidden="true" />;
}
