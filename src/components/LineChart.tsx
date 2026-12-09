import { useId, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { usePunctuation } from '@/i18n/I18nProvider';
import { LINE_CHART_W } from './lineChartSize';

export interface ChartSeries {
  points: readonly (readonly [number, number])[];
  label: string;
  /** Optional CSS stroke color. Defaults to the shared palette. */
  color?: string;
  /** Optional SVG stroke-dasharray (e.g. "6 3"), so series stay distinguishable without color. */
  dash?: string;
}

interface Axis {
  domain: readonly [number, number];
  log?: boolean;
  label: string;
  format: (v: number) => string;
  ticks: readonly number[];
}

interface LineChartProps {
  title: string;
  series: ChartSeries[];
  x: Axis;
  y: Axis;
  marker?: { x: number; y: number; label: string };
  /** Horizontal reference lines (e.g. a target). */
  refLines?: { y: number; label: string }[];
  /** Optional click handler on the plot area; receives the clicked x-axis value. */
  onSelectX?: (value: number) => void;
}

const W = LINE_CHART_W;
const H = 300;
const M = { top: 14, right: 16, bottom: 44, left: 64 };
const SERIES_COLORS = [
  'rgb(var(--accent))',
  'rgb(var(--p6))',
  'rgb(var(--p3))',
  'rgb(var(--p4))',
  'rgb(var(--p2))',
  'rgb(var(--p5))',
];

/** Small dependency-free SVG line chart with optional log axes, click-to-select and multi-series legend. */
export function LineChart({
  title,
  series,
  x,
  y,
  marker,
  refLines = [],
  onSelectX,
}: LineChartProps) {
  const { withColon, joinList } = usePunctuation();
  const clipId = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  // The point reached with the arrow keys, read out by the live region below (L-U00-04). Mouse
  // hover does not set it: every pixel would be announced.
  const [keyIdx, setKeyIdx] = useState<number | null>(null);
  const scale = (a: Axis, size: number, flip: boolean) => (v: number) => {
    const [lo, hi] = a.domain;
    const t = a.log
      ? Math.log10(Math.max(v, lo * 1e-6) / lo) / Math.log10(hi / lo)
      : (v - lo) / (hi - lo);
    const c = Math.max(-0.05, Math.min(1.05, t));
    return flip ? size - c * size : c * size;
  };
  const unscaleX = (px: number) => {
    const [lo, hi] = x.domain;
    const t = Math.max(0, Math.min(1, px / iw));
    return x.log ? lo * Math.pow(hi / lo, t) : lo + t * (hi - lo);
  };
  const iw = W - M.left - M.right;
  const ih = H - M.top - M.bottom;
  const sx = scale(x, iw, false);
  const sy = scale(y, ih, true);
  const path = (pts: ChartSeries['points']) =>
    pts
      .map(([px, py], i) => `${i === 0 ? 'M' : 'L'}${sx(px).toFixed(1)},${sy(py).toFixed(1)}`)
      .join('');

  const pointerToPlotX = (e: MouseEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return null;
    return ((e.clientX - rect.left) / rect.width) * iw;
  };

  const primary = series[0]?.points ?? [];
  const handleMove = (e: MouseEvent<SVGRectElement>) => {
    const px = pointerToPlotX(e);
    if (px === null || primary.length === 0) return;
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < primary.length; i++) {
      const d = Math.abs(sx(primary[i]![0]) - px);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    setHoverIdx(best);
  };

  const handleClick = (e: MouseEvent<SVGRectElement>) => {
    if (!onSelectX) return;
    const px = pointerToPlotX(e);
    if (px !== null) onSelectX(unscaleX(px));
  };

  // Arrow keys move the readout along the first series; Enter or Space selects that x.
  const handleKey = (e: KeyboardEvent<SVGRectElement>) => {
    if (e.nativeEvent.isComposing || primary.length === 0) return;
    const cur = hoverIdx ?? 0;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const step = e.key === 'ArrowRight' ? 1 : -1;
      const next = hoverIdx === null ? 0 : Math.max(0, Math.min(primary.length - 1, cur + step));
      setHoverIdx(next);
      setKeyIdx(next);
    } else if ((e.key === 'Enter' || e.key === ' ') && hoverIdx !== null && onSelectX) {
      e.preventDefault();
      onSelectX(primary[hoverIdx]![0]);
    }
  };

  // Every series' value at a point's x (the nearest point of each), named when there are several.
  const valuesAt = (pt: readonly [number, number] | undefined) =>
    pt
      ? series.map((s) => {
          let best = s.points[0];
          for (const q of s.points)
            if (Math.abs(q[0] - pt[0]) < Math.abs(best![0] - pt[0])) best = q;
          return { label: s.label, value: best ? best[1] : null };
        })
      : [];
  const hoverPt = hoverIdx !== null ? primary[hoverIdx] : undefined;
  const hoverValues = valuesAt(hoverPt);
  const keyPt = keyIdx !== null ? primary[keyIdx] : undefined;
  const readout = keyPt
    ? joinList([
        withColon(x.label) + x.format(keyPt[0]),
        ...(series.length > 1
          ? valuesAt(keyPt).map(
              (h) => withColon(h.label) + (h.value === null ? '—' : y.format(h.value)),
            )
          : [withColon(y.label) + y.format(keyPt[1])]),
      ])
    : '';
  const markerX = marker ? sx(marker.x) : 0;
  const markerY = marker ? Math.max(0, Math.min(ih, sy(marker.y))) : 0;
  // Flip marker label below the dot when near the top border so it is never clipped, and to the
  // other side of the dot when a reference-line label sits at the same height.
  const above = markerY - 10;
  const below = markerY + 18;
  const refLabelYs = refLines.map((r) => Math.max(12, sy(r.y) - 5));
  const clashes = (ly: number) => refLabelYs.some((ry) => Math.abs(ry - ly) < 14);
  const preferAbove = markerY >= 20;
  const markerLabelY = preferAbove
    ? clashes(above) && !clashes(below) && below <= ih
      ? below
      : above
    : clashes(below) && markerY - 10 >= 12
      ? above
      : below;
  // The marker label sits on the right of its dot near the right edge, on the left otherwise.
  const markerOnRight = markerX > iw * 0.7;
  // When neither height is free (the marker near the bottom of a tall axis), a reference label at
  // the marker label's height moves to the other end of its line (L-U00-02).
  const refLabelAtStart = (ry: number) =>
    !!marker && markerOnRight && Math.abs(ry - markerLabelY) < 14;

  return (
    <div>
      <svg
        // An img hides its children from assistive technology; with a focusable plot area the chart
        // is a group instead.
        role={onSelectX ? 'group' : 'img'}
        aria-label={title}
        viewBox={`0 0 ${W} ${H}`}
        className="block h-auto w-full font-sans"
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={0} y={0} width={iw} height={ih} />
          </clipPath>
        </defs>
        <g transform={`translate(${M.left},${M.top})`}>
          {y.ticks.map((t) => (
            <g key={`y${t}`}>
              <line x1={0} x2={iw} y1={sy(t)} y2={sy(t)} stroke="rgb(var(--border))" />
              <text x={-8} y={sy(t) + 4} textAnchor="end" fontSize={11} fill="rgb(var(--muted))">
                {y.format(t)}
              </text>
            </g>
          ))}
          {x.ticks.map((t) => (
            <g key={`x${t}`}>
              <line x1={sx(t)} x2={sx(t)} y1={ih} y2={ih + 4} stroke="rgb(var(--muted))" />
              <text
                x={sx(t)}
                y={ih + 17}
                textAnchor={sx(t) > iw - 24 ? 'end' : 'middle'}
                fontSize={11}
                fill="rgb(var(--muted))"
              >
                {x.format(t)}
              </text>
            </g>
          ))}
          <line x1={0} x2={iw} y1={ih} y2={ih} stroke="rgb(var(--muted))" />
          <line x1={0} x2={0} y1={0} y2={ih} stroke="rgb(var(--muted))" />
          <g clipPath={`url(#${clipId})`}>
            {refLines.map((r) => (
              <g key={r.label}>
                <line
                  x1={0}
                  x2={iw}
                  y1={sy(r.y)}
                  y2={sy(r.y)}
                  stroke="rgb(var(--warn))"
                  strokeDasharray="5 4"
                />
                <text
                  x={refLabelAtStart(Math.max(12, sy(r.y) - 5)) ? 4 : iw - 4}
                  y={Math.max(12, sy(r.y) - 5)}
                  textAnchor={refLabelAtStart(Math.max(12, sy(r.y) - 5)) ? 'start' : 'end'}
                  fontSize={11}
                  fill="rgb(var(--warn))"
                >
                  {r.label}
                </text>
              </g>
            ))}
            {series.map((s, idx) => (
              <path
                key={s.label}
                d={path(s.points)}
                fill="none"
                stroke={s.color ?? SERIES_COLORS[idx % SERIES_COLORS.length]}
                strokeWidth={2.5}
                strokeDasharray={s.dash}
              />
            ))}
          </g>
          {hoverPt && (
            <g pointerEvents="none">
              <line
                x1={sx(hoverPt[0])}
                x2={sx(hoverPt[0])}
                y1={0}
                y2={ih}
                stroke="rgb(var(--muted))"
                strokeDasharray="2 3"
                opacity={0.45}
              />
              <circle
                cx={sx(hoverPt[0])}
                cy={Math.max(0, Math.min(ih, sy(hoverPt[1])))}
                r={4}
                fill="rgb(var(--text))"
                stroke="rgb(var(--surface))"
                strokeWidth={1.5}
              />
              <text
                x={sx(hoverPt[0]) + (sx(hoverPt[0]) > iw * 0.65 ? -8 : 8)}
                y={Math.max(
                  14,
                  Math.min(
                    ih - 6 - 14 * (series.length > 1 ? hoverValues.length : 0),
                    sy(hoverPt[1]) + 16,
                  ),
                )}
                textAnchor={sx(hoverPt[0]) > iw * 0.65 ? 'end' : 'start'}
                fontSize={11}
                fill="rgb(var(--muted))"
              >
                {series.length > 1 ? (
                  <>
                    <tspan>{x.format(hoverPt[0])}</tspan>
                    {hoverValues.map((h) => (
                      <tspan
                        key={h.label}
                        x={sx(hoverPt[0]) + (sx(hoverPt[0]) > iw * 0.65 ? -8 : 8)}
                        dy={14}
                      >
                        {withColon(h.label) + (h.value === null ? '—' : y.format(h.value))}
                      </tspan>
                    ))}
                  </>
                ) : (
                  `${x.format(hoverPt[0])}, ${y.format(hoverPt[1])}`
                )}
              </text>
            </g>
          )}
          {marker && (
            <g pointerEvents="none">
              <line
                x1={markerX}
                x2={markerX}
                y1={markerY}
                y2={ih}
                stroke="rgb(var(--text))"
                strokeDasharray="2 3"
                opacity={0.5}
              />
              <circle
                cx={markerX}
                cy={markerY}
                r={6}
                fill="rgb(var(--accent))"
                stroke="rgb(var(--surface))"
                strokeWidth={2}
              />
              <text
                x={markerX + (markerOnRight ? -10 : 10)}
                y={markerLabelY}
                textAnchor={markerOnRight ? 'end' : 'start'}
                fontSize={12}
                fontWeight={600}
                fill="rgb(var(--text))"
              >
                {marker.label}
              </text>
            </g>
          )}
          <rect
            x={0}
            y={0}
            width={iw}
            height={ih}
            fill="transparent"
            className={onSelectX ? 'cursor-crosshair' : undefined}
            onMouseMove={handleMove}
            onMouseLeave={() => setHoverIdx(null)}
            onClick={handleClick}
            tabIndex={onSelectX ? 0 : undefined}
            role={onSelectX ? 'button' : undefined}
            aria-label={onSelectX ? withColon(title) + x.label : undefined}
            onKeyDown={onSelectX ? handleKey : undefined}
            onBlur={
              onSelectX
                ? () => {
                    setHoverIdx(null);
                    setKeyIdx(null);
                  }
                : undefined
            }
          />
          <text x={iw / 2} y={ih + 36} textAnchor="middle" fontSize={12} fill="rgb(var(--muted))">
            {x.label}
          </text>
          <text
            transform={`translate(${-50},${ih / 2}) rotate(-90)`}
            textAnchor="middle"
            fontSize={12}
            fill="rgb(var(--muted))"
          >
            {y.label}
          </text>
        </g>
      </svg>
      {onSelectX && (
        <p className="sr-only" aria-live="polite">
          {readout}
        </p>
      )}
      {series.length > 1 && (
        <ul className="m-0 mt-1 flex list-none flex-wrap justify-center gap-x-4 gap-y-1 p-0 text-xs text-muted">
          {series.map((s, idx) => (
            <li key={s.label} className="flex items-center gap-1.5">
              {s.dash ? (
                <svg aria-hidden="true" width="20" height="6" className="shrink-0">
                  <line
                    x1="0"
                    y1="3"
                    x2="20"
                    y2="3"
                    strokeWidth={2.5}
                    strokeDasharray={s.dash}
                    stroke={s.color ?? SERIES_COLORS[idx % SERIES_COLORS.length]}
                  />
                </svg>
              ) : (
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ background: s.color ?? SERIES_COLORS[idx % SERIES_COLORS.length] }}
                />
              )}
              {s.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
