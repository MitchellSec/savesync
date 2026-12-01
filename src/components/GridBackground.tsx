import { useEffect, useRef } from 'react';

/** Grid pitch in CSS pixels: the layout's 1px rules continued across the field. */
const STEP = 48;
/** Width of the pulse's bright band, in CSS pixels. */
const BAND = 260;
/** The pulse crosses the screen in this long, then the grid rests before the next one. */
const TRAVEL = 4200;
const REST = 3800;
/** How steeply the pulse's front leans (x + y * SLANT is constant along it). */
const SLANT = 0.6;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Background of the signed-in app: a faint white grid with ticks on its crossings, and every
 * few seconds a soft white pulse that travels diagonally across it, brightening the rules it
 * passes, as if the field were being read. White only; the neon stays reserved for the cloud.
 * Pauses while the tab is hidden and holds the plain grid under reduced motion. Decorative.
 */
export function GridBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const base = document.createElement('canvas');
    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;
    let timer = 0;
    let start = performance.now();

    function drawBase() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      for (const c of [canvas!, base]) {
        c.width = Math.round(width * dpr);
        c.height = Math.round(height * dpr);
      }
      const b = base.getContext('2d')!;
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      b.fillStyle = 'rgb(255 255 255 / 0.07)';
      for (let x = 0; x <= width; x += STEP) b.fillRect(x, 0, 1 / dpr, height);
      for (let y = 0; y <= height; y += STEP) b.fillRect(0, y, width, 1 / dpr);
      b.fillStyle = 'rgb(255 255 255 / 0.2)';
      for (let x = 0; x <= width; x += STEP) for (let y = 0; y <= height; y += STEP) b.fillRect(x - 2, y, 5, 1);
      paint(-Infinity);
    }

    /** Draws the grid with the pulse's front at `front` (in x + y * SLANT units). */
    function paint(front: number) {
      ctx!.setTransform(1, 0, 0, 1, 0, 0);
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      ctx!.drawImage(base, 0, 0);
      if (!Number.isFinite(front)) return;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const line = 1 / dpr;
      for (let x = 0; x <= width; x += STEP) {
        for (let y = 0; y <= height; y += STEP) {
          const alpha = Math.max(0, 1 - Math.abs(x + y * SLANT - front) / BAND) * 0.42;
          if (alpha < 0.01) continue;
          ctx!.fillStyle = `rgb(255 255 255 / ${alpha.toFixed(3)})`;
          ctx!.fillRect(x, y, STEP, line);
          ctx!.fillRect(x, y, line, STEP);
          if (alpha > 0.3) ctx!.fillRect(x - 2, y - 2, 5, 5);
        }
      }
    }

    function tick(now: number) {
      const elapsed = now - start;
      if (elapsed >= TRAVEL) {
        paint(-Infinity);
        // Rest without any animation frame running, then start the next pulse.
        timer = window.setTimeout(() => {
          start = performance.now();
          frame = requestAnimationFrame(tick);
        }, REST);
        return;
      }
      const span = width + height * SLANT + BAND * 2;
      paint(-BAND + ease(elapsed / TRAVEL) * span);
      frame = requestAnimationFrame(tick);
    }

    function stop() {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    }

    function run() {
      stop();
      paint(-Infinity);
      if (reduced.matches || document.hidden) return;
      // The first pulse waits a moment, so it never competes with the view's own scan.
      timer = window.setTimeout(() => {
        start = performance.now();
        frame = requestAnimationFrame(tick);
      }, 1200);
    }

    drawBase();
    run();
    const onResize = () => {
      drawBase();
      run();
    };
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', run);
    reduced.addEventListener('change', run);
    return () => {
      stop();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', run);
      reduced.removeEventListener('change', run);
    };
  }, []);

  return <canvas ref={ref} className="grid-background" aria-hidden="true" />;
}
