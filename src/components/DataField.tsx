import { useEffect, useRef } from 'react';

// Black-and-white data field for the sign-in screen: seeded barcode columns with one sine line
// travelling across them. The bars never change; only the sine drifts, and it holds still under
// prefers-reduced-motion.

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function DataField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: false });
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let bars: { x: number; w: number; a: number; top: number; bottom: number }[] = [];
    let frame = 0;
    let start = performance.now();

    function layout() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas!.clientWidth;
      height = canvas!.clientHeight;
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      const rand = seeded(20261201);
      bars = [];
      let x = 0;
      while (x < width) {
        // Density bands: packed code blocks alternate with sparse stretches of field.
        const band = Math.sin((x / width) * Math.PI * 5.4) + Math.sin((x / width) * Math.PI * 13) * 0.4;
        // Quiet stretches carry no bars at all, so the dense bands read as signal against the void.
        if (band < -0.55) {
          x += 6;
          continue;
        }
        const dense = band > 0.2;
        const w = rand() < (dense ? 0.3 : 0.12) ? 2 : 1;
        const gap = dense ? 1 + Math.floor(rand() * 3) : 3 + Math.floor(rand() * 12);
        const strong = rand() < (dense ? 0.26 : 0.06);
        const broken = rand() < (dense ? 0.28 : 0.55);
        const top = broken ? height * (0.1 + rand() * 0.5) : 0;
        bars.push({ x, w, a: strong ? 0.85 : 0.14 + rand() * 0.22, top, bottom: broken ? top + height * (0.08 + rand() * 0.3) : height });
        x += w + gap;
      }
    }

    function draw(time: number) {
      ctx!.fillStyle = '#000';
      ctx!.fillRect(0, 0, width, height);
      for (const bar of bars) {
        ctx!.fillStyle = `rgba(255,255,255,${bar.a})`;
        ctx!.fillRect(bar.x, bar.top, bar.w, bar.bottom - bar.top);
      }
      const phase = reduced.matches ? 0 : (time - start) / 9000;
      const amp = height * 0.16;
      const mid = height * 0.46;
      ctx!.strokeStyle = '#fff';
      ctx!.lineWidth = 1.25;
      ctx!.beginPath();
      for (let px = 0; px <= width; px += 4) {
        const y = mid + Math.sin(px / width * Math.PI * 2.6 + phase * Math.PI * 2) * amp;
        if (px === 0) ctx!.moveTo(px, y);
        else ctx!.lineTo(px, y);
      }
      ctx!.stroke();
      // Square markers where the sine crosses quarter points of the field.
      ctx!.fillStyle = '#fff';
      for (const q of [0.16, 0.41, 0.66, 0.9]) {
        const px = width * q;
        const y = mid + Math.sin(q * Math.PI * 2.6 + phase * Math.PI * 2) * amp;
        ctx!.fillRect(px - 3, y - 3, 6, 6);
      }
    }

    function loop(time: number) {
      draw(time);
      if (!reduced.matches) frame = requestAnimationFrame(loop);
    }

    function restart() {
      cancelAnimationFrame(frame);
      start = performance.now();
      layout();
      frame = requestAnimationFrame(loop);
    }

    restart();
    const resize = new ResizeObserver(restart);
    resize.observe(canvas);
    reduced.addEventListener('change', restart);
    const visibility = () => (document.hidden ? cancelAnimationFrame(frame) : restart());
    document.addEventListener('visibilitychange', visibility);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      reduced.removeEventListener('change', restart);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);

  return <canvas ref={canvasRef} className="data-field" aria-hidden="true" />;
}
