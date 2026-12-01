import { useLayoutEffect, useRef, useState } from 'react';
import type { BackupMeta } from '../lib/db';

const DAY = 86_400_000;
const MIN_SPAN = 30 * DAY;
const HEIGHT = 24;
/** A copy made this recently is new: its bar grows up from the baseline once. */
const FRESH = 60_000;

interface Props {
  backups: BackupMeta[];
  /** Copies made up to this moment are already in the cloud and draw in the brand colour. */
  syncedAt?: number;
  className?: string;
}

/**
 * Places each copy by date, newest first from the right edge, on whole device pixels.
 * Copies made close together would land on the same spot, so each keeps a 1px gap from its
 * newer neighbour: three copies on one day read as three bars, not one.
 */
function placeBars(copies: BackupMeta[], first: number, span: number, largest: number, width: number) {
  const placed: { copy: BackupMeta; x: number; w: number }[] = [];
  let limit = width;
  for (const copy of [...copies].reverse()) {
    const w = 2 + Math.round((copy.storedSize / largest) * 2);
    const x = Math.max(0, Math.round(Math.min(((copy.createdAt - first) / span) * width, limit) - w));
    placed.push({ copy, x, w });
    limit = x - 1;
  }
  return placed;
}

/**
 * A game's backup history as a barcode: one bar per active copy, placed by date across the
 * period it covers (at least 30 days), wider for bigger copies. Drawn at its real pixel width so
 * bars stay crisp. Decorative; the text beside it says the same thing for screen readers.
 */
export function BackupBarcode({ backups, syncedAt, className }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(160);

  useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const measure = () => setWidth(Math.max(40, Math.round(svg.getBoundingClientRect().width)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  const copies = backups.filter((b) => !b.trashed).sort((a, b) => a.createdAt - b.createdAt);
  const now = Date.now();
  const first = copies.length ? Math.min(copies[0].createdAt, now - MIN_SPAN) : now - MIN_SPAN;
  const span = Math.max(now - first, MIN_SPAN);
  const largest = Math.max(1, ...copies.map((c) => c.storedSize));
  const ticks = Math.floor(width / 6);

  return (
    <svg
      ref={ref}
      className={`backup-barcode${className ? ` ${className}` : ''}`}
      data-empty={copies.length === 0}
      viewBox={`0 0 ${width} ${HEIGHT}`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {/* Baseline ticks: the empty field every copy lands on. */}
      {Array.from({ length: ticks + 1 }, (_, i) => (
        <rect key={`t${i}`} className="barcode-tick" x={i * 6} y={i % 5 === 0 ? 12 : 17} width="1" height={i % 5 === 0 ? 12 : 7} />
      ))}
      {placeBars(copies, first, span, largest, width).map(({ copy, x, w }) => {
        const inCloud = syncedAt !== undefined && copy.createdAt <= syncedAt;
        const fresh = now - copy.createdAt < FRESH;
        const classes = ['barcode-bar', inCloud ? '' : 'barcode-bar-local', fresh ? 'barcode-bar-new' : ''].filter(Boolean).join(' ');
        return <rect key={copy.id} className={classes} x={x} y="0" width={w} height={HEIGHT} />;
      })}
    </svg>
  );
}
