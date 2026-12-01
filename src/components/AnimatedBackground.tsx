import { useEffect, useRef } from 'react';

// Canvas background: flowing neon-green lines with travelling light pulses and drifting particles.

const TAU = Math.PI * 2;
const ACCENT = '#A6FF00';
/** Base height profile of the main wave across the screen (Catmull-Rom interpolated). */
const PROFILE = [0.78, 0.84, 0.931, 0.944, 0.922, 0.927, 0.915, 0.846, 0.803, 0.826, 0.871, 0.896, 0.872, 0.783, 0.701, 0.642];

interface Viewport {
  width: number;
  height: number;
  compact: boolean;
}

const fract = (x: number) => x - Math.floor(x);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const green = (alpha: number) => `rgba(166,255,0,${clamp01(alpha)})`;
const GREEN_STEPS = Array.from({ length: 65 }, (_, i) => green(i / 64));

function profileAt(x: number): number {
  const t = x * (PROFILE.length - 1);
  const i = Math.floor(t);
  const f = t - i;
  const p0 = PROFILE[Math.max(0, i - 1)];
  const p1 = PROFILE[i];
  const p2 = PROFILE[Math.min(PROFILE.length - 1, i + 1)];
  const p3 = PROFILE[Math.min(PROFILE.length - 1, i + 2)];
  return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));
}

/** Vertical position (0..1) of wave `layer` at horizontal position x and time t. */
function waveY(x: number, t: number, layer: number, compact: boolean): number {
  const a = Math.sin(TAU * (x * 1.7 - t * (0.09 + layer * 0.004)));
  const b = Math.sin(TAU * (x * 3.1 - t * (0.041 + layer * 0.003) + layer * 0.23));
  const c = Math.sin(TAU * (x * 1.1 - t * 0.027) + layer * 0.54);
  const y = profileAt(x) + a * 0.019 + b * 0.012 + layer * c * 0.016;
  return compact ? 0.18 + y * 0.83 : y;
}

function tracePath(ctx: CanvasRenderingContext2D, vp: Viewport, curve: (x: number) => number, from: number, to: number, steps: number) {
  ctx.beginPath();
  ctx.moveTo(from * vp.width, curve(from) * vp.height);
  for (let i = 1; i <= steps; i++) {
    const x = from + ((to - from) * i) / steps;
    ctx.lineTo(x * vp.width, curve(x) * vp.height);
  }
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, alpha: number) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, green(alpha));
  gradient.addColorStop(0.28, green(alpha * 0.42));
  gradient.addColorStop(1, green(0));
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** A highlighted line with a light pulse travelling along it. */
function pulseLine(
  ctx: CanvasRenderingContext2D,
  vp: Viewport,
  curve: (x: number) => number,
  from: number,
  to: number,
  t: number,
  seed: number,
  strength: number,
) {
  const phase = fract(t / (3.45 + seed * 0.43) + seed * 0.269);
  const head = from + (to - from) * phase;
  const fade = Math.sin(Math.PI * phase) ** 2;
  const flicker = 0.72 + Math.sin((TAU * t) / (4.1 + seed * 0.29)) * 0.22;
  const glowRadius = vp.compact ? 54 : Math.min(154, vp.width * 0.086);
  glow(ctx, head * vp.width, curve(head) * vp.height, glowRadius, 0.27 * fade * strength);

  const base = 0.13 * strength;
  const lineGradient = ctx.createLinearGradient(from * vp.width, 0, to * vp.width, 0);
  lineGradient.addColorStop(0, green(base));
  lineGradient.addColorStop(phase, green(base + fade * flicker * strength));
  lineGradient.addColorStop(1, green(base));
  tracePath(ctx, vp, curve, from, to, vp.compact ? 66 : 112);
  ctx.lineWidth = vp.compact ? 3.5 : 5;
  ctx.strokeStyle = green(strength * 0.13);
  ctx.stroke();
  ctx.lineWidth = 1.05 + strength * 0.45;
  ctx.strokeStyle = lineGradient;
  ctx.stroke();

  const tailStart = Math.max(from, head - (to - from) * 0.094);
  const tailEnd = Math.min(to, head + (to - from) * 0.019);
  const tail = ctx.createLinearGradient(tailStart * vp.width, 0, tailEnd * vp.width, 0);
  tail.addColorStop(0, green(0));
  tail.addColorStop(0.8, green(fade * flicker * strength));
  tail.addColorStop(1, green(0));
  tracePath(ctx, vp, curve, tailStart, tailEnd, 14);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = tail;
  ctx.stroke();

  ctx.globalAlpha = fade * strength * 0.85;
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.arc(head * vp.width, curve(head) * vp.height, vp.compact ? 1 : 1.5, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function particles(ctx: CanvasRenderingContext2D, vp: Viewport, t: number) {
  const columns = Math.min(119, Math.max(35, Math.round(vp.width / (vp.compact ? 9 : 14))));
  const rows = vp.compact ? 12 : 19;
  for (let row = 0; row < rows; row++) {
    const depth = row / rows;
    const speed = 0.015 + depth * 0.012;
    for (let col = 0; col < columns; col++) {
      const seed = col * 37 + row * 23;
      const x = fract(col / columns + t * speed + depth * 0.036);
      const y =
        waveY(x, t, 0, vp.compact) + depth * 0.118 + Math.sin(TAU * (x * 2.65 - t * 0.037 + depth * 0.66)) * depth * 0.071;
      const twinkle = fract(t / (4 + (seed % 5)) + seed * 0.271);
      const alpha =
        (0.16 + Math.sin(twinkle * Math.PI) ** 2 * 0.84) *
        (0.16 + (seed % 7) * 0.042) *
        Math.min(1, x * 26, (1 - x) * 26) *
        (1 - depth * 0.54);
      ctx.fillStyle = GREEN_STEPS[Math.round(alpha * 64)];
      const size = (0.65 + (seed % 5) * 0.17) * (vp.compact ? 0.84 : 1);
      ctx.fillRect(x * vp.width, y * vp.height, size, size);
    }
  }
  for (let i = 0; i < (vp.compact ? 12 : 23); i++) {
    const life = fract(t / (5 + (i % 8)) + i * 0.371);
    const x = fract(i * 0.618 + 0.043 + life * 0.045);
    const high = i % 3 === 0;
    const y = high ? 0.15 + fract(i * 0.313) * 0.56 : 0.71 + fract(i * 0.413) * 0.26;
    if (high && x > 0.13 && x < 0.84) continue; // keep upper sparks near the edges
    const alpha = Math.sin(life * Math.PI) ** 2 * (0.18 + (i % 5) * 0.11);
    const radius = 0.65 + (i % 5) * 0.23;
    ctx.fillStyle = green(alpha);
    ctx.beginPath();
    ctx.arc(x * vp.width, (y - life * 0.018) * vp.height, radius, 0, TAU);
    ctx.fill();
  }
}

function drawFrame(ctx: CanvasRenderingContext2D, vp: Viewport, t: number) {
  const { width, height, compact } = vp;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);
  particles(ctx, vp, t);
  for (let layer = 0; layer < 6; layer++) {
    tracePath(ctx, vp, (x) => waveY(x, t, layer - 2, compact), 0, 1, compact ? 64 : 106);
    ctx.lineWidth = layer % 2 ? 0.72 : 0.51;
    ctx.strokeStyle = green(0.15 + 0.048 * Math.sin(t * 0.9 + layer));
    ctx.stroke();
  }
  pulseLine(ctx, vp, (x) => waveY(x, t, 0, compact), 0, 1, t, 0, 0.95);
  pulseLine(ctx, vp, (x) => waveY(x, t + 1.8, 2.6, compact) + 0.019, 0, 1, t, 1, 0.78);
  pulseLine(ctx, vp, (x) => waveY(x, t + 3, -2.5, compact) + 0.037, 0, 1, t, 2, 0.59);
  pulseLine(
    ctx,
    vp,
    (x) => 0.085 + (1 - x) ** 1.15 * 0.77 + Math.sin(TAU * (x * 2.1 - t * 0.06)) * 0.018,
    compact ? 0.63 : 0.58,
    1,
    t,
    3,
    compact ? 0.37 : 0.64,
  );
  pulseLine(ctx, vp, (x) => 0.15 + x * 0.02 + Math.sin(TAU * (x * 1.3 - t * 0.05)) * 0.017, 0, compact ? 0.17 : 0.26, t, 4, 0.3);
  pulseLine(ctx, vp, (x) => 0.25 + x * 1.02 + Math.sin(TAU * (x * 1.5 - t * 0.073)) * 0.012, 0, compact ? 0.11 : 0.19, t, 5, 0.25);
}

export function AnimatedBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: false });
    if (!canvas || !ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let viewport: Viewport = { width: 0, height: 0, compact: false };
    let frame = 0;
    let lastTime = 0;
    let elapsed = 0;
    let focused = !document.hidden;

    const shouldAnimate = () =>
      focused && !document.hidden && !reducedMotion.matches && viewport.width > 0 && viewport.height > 0;

    const tick = (now: number) => {
      frame = 0;
      if (!shouldAnimate()) return;
      const interval = 1000 / (viewport.compact ? 30 : 40);
      if (!lastTime || now - lastTime >= interval - 1) {
        if (lastTime) elapsed += Math.min(0.1, (now - lastTime) / 1000);
        lastTime = now;
        drawFrame(ctx, viewport, elapsed);
      }
      frame = requestAnimationFrame(tick);
    };

    function update() {
      if (shouldAnimate()) {
        frame ||= requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
        lastTime = 0;
      }
    }

    function resize() {
      const { width, height } = canvas!.getBoundingClientRect();
      if (!width || !height) return;
      // Cap the backing store at ~2.4 MP to keep the animation cheap on large screens.
      const ratio = Math.min(window.devicePixelRatio || 1, 1.65, Math.sqrt(2_400_000 / (width * height)));
      canvas!.width = Math.round(width * ratio);
      canvas!.height = Math.round(height * ratio);
      ctx!.setTransform(canvas!.width / width, 0, 0, canvas!.height / height, 0, 0);
      viewport = { width, height, compact: width <= 760 };
      drawFrame(ctx!, viewport, elapsed);
      update();
    }

    const onBlur = () => {
      focused = false;
      update();
    };
    const onFocus = () => {
      focused = true;
      update();
    };
    const onVisibility = () => {
      focused = !document.hidden && document.hasFocus();
      update();
    };

    window.addEventListener('resize', resize);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    reducedMotion.addEventListener('change', update);
    resize();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      reducedMotion.removeEventListener('change', update);
    };
  }, []);

  return <canvas className="animated-background" aria-hidden="true" ref={canvasRef} />;
}
