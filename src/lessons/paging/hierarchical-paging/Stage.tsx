import { useId } from 'react';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor } from '@/components/scrollLayout';
import {
  diagramLevels,
  tableSize,
  CONFIGS,
  hex,
  type ScenarioId,
  type WalkState,
  type Row,
} from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const KIND_STYLE: Record<Row['kind'], string> = {
  read: 'border-warn bg-warn/10',
  pointer: 'border-accent bg-accent/10',
  leaf: 'border-ok bg-ok/10',
  absent: 'border-err bg-err/10',
};

export function Stage({ scenario, state, t }: { scenario: ScenarioId; state: WalkState; t: T }) {
  const cfg = CONFIGS[scenario];
  const arrowId = useId();
  const levels = diagramLevels(cfg);
  // a huge page ends the walk at a leaf before the last column: that column is skipped
  const leafAt = state.rows.findIndex((r) => r.kind === 'leaf');
  const skipped = (i: number) => leafAt >= 0 && i > leafAt;
  const activeField =
    state.phase === 'walk' || state.phase === 'fault'
      ? state.rows.length - 1
      : state.phase === 'combine' || state.phase === 'access'
        ? state.fields.length - 1
        : -1;

  const cols = levels.length + 2; // CR3 + each level + Frame/PA
  const svgW = Math.max(540, cols * 112);
  const svgH = 128;
  // smallest label: 11 units, ≥ 10 px on a phone; narrower than this the walk scrolls (§8)
  const minWidth = minWidthFor(svgW, 11);

  return (
    <div className="flex flex-col gap-3">
      <ScrollArea
        label={t('walk.title')}
        minWidth={minWidth}
        className="rounded-lg border border-border bg-surface p-2"
      >
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="block h-auto w-full"
          role="img"
          aria-label={t('walk.title')}
        >
          <defs>
            <marker
              id={arrowId}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="rgb(var(--accent))" />
            </marker>
          </defs>
          {/* CR3 root box */}
          <rect
            x={10}
            y={42}
            width={66}
            height={44}
            rx={6}
            fill="rgb(var(--surface-2))"
            stroke={state.rows.length > 0 ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
            strokeWidth={state.rows.length > 0 ? 2 : 1.5}
          />
          <text
            x={43}
            y={62}
            textAnchor="middle"
            fontSize={11}
            fontWeight={700}
            fill="rgb(var(--text))"
          >
            CR3
          </text>
          {/* Level tables */}
          {levels.map((lv, i) => {
            const x = 96 + i * 108;
            const row = state.rows[i];
            const prevX = i === 0 ? 76 : 96 + (i - 1) * 108 + 84;
            const walked = row !== undefined;
            const stroke = !walked
              ? 'rgb(var(--border))'
              : row.kind === 'absent'
                ? 'rgb(var(--err))'
                : row.kind === 'leaf'
                  ? 'rgb(var(--ok))'
                  : 'rgb(var(--accent))';
            const idxVal = state.fields[i]?.value ?? 0;
            const skip = skipped(i);
            return (
              <g key={lv.name + i}>
                {!skip && (
                  <line
                    x1={prevX}
                    y1={64}
                    x2={x - 2}
                    y2={64}
                    stroke={walked ? stroke : 'rgb(var(--border))'}
                    strokeWidth={walked ? 2 : 1.2}
                    strokeDasharray={walked ? undefined : '4 3'}
                    markerEnd={walked ? `url(#${arrowId})` : undefined}
                  />
                )}
                {/* VA index slice arrow down */}
                <text
                  x={x + 42}
                  y={16}
                  textAnchor="middle"
                  fontSize={11}
                  fill={i === activeField ? 'rgb(var(--accent))' : 'rgb(var(--muted))'}
                  fontWeight={i === activeField ? 700 : 400}
                >
                  {skip ? '—' : `[${idxVal}]`}
                </text>
                <line
                  x1={x + 42}
                  y1={20}
                  x2={x + 42}
                  y2={38}
                  stroke={i === activeField ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
                  strokeWidth={1.2}
                  markerEnd={`url(#${arrowId})`}
                />
                <rect
                  x={x}
                  y={40}
                  width={84}
                  height={48}
                  rx={6}
                  fill="rgb(var(--surface-2))"
                  stroke={stroke}
                  strokeWidth={walked ? 2.2 : 1.2}
                  strokeDasharray={walked ? undefined : '3 3'}
                />
                <text
                  x={x + 42}
                  y={59}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={700}
                  fill="rgb(var(--text))"
                >
                  {lv.name}
                </text>
                <text x={x + 42} y={76} textAnchor="middle" fontSize={11} fill="rgb(var(--muted))">
                  {skip
                    ? t('svg.skipped')
                    : row
                      ? row.kind === 'absent'
                        ? t('row.absent')
                        : row.kind === 'read'
                          ? '...'
                          : t('svg.frame', { f: row.frame ?? '' })
                      : t('svg.bits', { n: lv.bits })}
                </text>
              </g>
            );
          })}
          {/* Final Frame + Offset -> PA */}
          {(() => {
            const x = 96 + levels.length * 108;
            // from the leaf's column: past a skipped column the arrow runs below it
            const from = leafAt >= 0 ? leafAt : levels.length - 1;
            const prevX = 96 + from * 108 + 84;
            const detour = from < levels.length - 1;
            const hasPa = state.pa !== null;
            const hasLeaf = state.rows.some((r) => r.kind === 'leaf');
            const fault = state.rows.some((r) => r.kind === 'absent');
            const active = hasLeaf || hasPa;
            const stroke = fault
              ? 'rgb(var(--err))'
              : hasPa
                ? 'rgb(var(--ok))'
                : 'rgb(var(--border))';
            return (
              <g>
                <path
                  d={
                    detour
                      ? `M${prevX} 64 H${prevX + 8} V104 H${x - 10} V64 H${x - 2}`
                      : `M${prevX} 64 H${x - 2}`
                  }
                  fill="none"
                  stroke={stroke}
                  strokeWidth={active ? 2 : 1.2}
                  strokeDasharray={active ? undefined : '4 3'}
                  markerEnd={active ? `url(#${arrowId})` : undefined}
                />
                <rect
                  x={x}
                  y={40}
                  width={Math.max(88, svgW - x - 10)}
                  height={48}
                  rx={6}
                  fill="rgb(var(--surface-2))"
                  stroke={stroke}
                  strokeWidth={active || fault ? 2.2 : 1.2}
                />
                <text
                  x={x + Math.max(88, svgW - x - 10) / 2}
                  y={58}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={700}
                  fill="rgb(var(--text))"
                >
                  {fault ? t('svg.fault') : 'PA'}
                </text>
                <text
                  x={x + Math.max(88, svgW - x - 10) / 2}
                  y={76}
                  textAnchor="middle"
                  fontSize={11}
                  fill="rgb(var(--muted))"
                >
                  {fault ? '' : (state.pa ?? t('svg.plusOffset'))}
                </text>
              </g>
            );
          })()}
        </svg>
      </ScrollArea>

      <section aria-label={t('va.title')}>
        <p className="label mb-1.5">
          {t('va.title')} · <span className="font-mono">{state.va}</span>
        </p>
        <ol className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {state.fields.map((f, i) => (
            <li
              key={f.label + i}
              aria-current={i === activeField ? 'step' : undefined}
              className={`min-w-[4.5rem] flex-1 rounded-md border-2 px-2 py-1.5 text-center text-xs transition-colors ${
                i === activeField ? 'border-accent bg-accent/15' : 'border-border bg-surface-2'
              }`}
              style={{ flexGrow: Math.max(1, f.bits / 4) }}
            >
              <div className="font-semibold">
                {i === state.fields.length - 1 ? t('va.offset') : f.label}
              </div>
              <div className="font-mono text-sm">
                {i === state.fields.length - 1 ? hex(f.value) : f.value}
              </div>
              <div className="text-[11px] text-muted">{t('va.bits', { bits: f.bits })}</div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label={t('walk.title')} className="min-h-[9rem]">
        <p className="label mb-1.5">{t('walk.title')}</p>
        {state.rows.length === 0 ? (
          <p className="m-0 text-sm text-muted">{t('walk.empty')}</p>
        ) : (
          <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
            {state.rows.map((r, i) => {
              const size = tableSize(cfg, i);
              return (
                <li
                  key={r.name + i}
                  className={`rounded-md border-l-4 px-3 py-1.5 text-sm ${KIND_STYLE[r.kind]}`}
                >
                  <p className="m-0 font-semibold">
                    {r.name}{' '}
                    <span className="text-xs font-normal text-muted">
                      ({size.entries} × {cfg.pteBytes} B)
                    </span>
                  </p>
                  <p className="m-0 text-xs">
                    {t('row.table')} <span className="font-mono">{r.table}</span> · [{r.index}] →{' '}
                    {t('row.entry')} <span className="font-mono">{r.entryAddr}</span>
                  </p>
                  <p className="m-0 text-xs">
                    {r.kind === 'absent' && <strong>{t('row.absent')}</strong>}
                    {r.kind === 'read' && <span className="text-muted">{t('row.unread')}</span>}
                    {(r.kind === 'pointer' || r.kind === 'leaf') && (
                      <>
                        {t('row.frame')} <span className="font-mono">{r.frame}</span>
                        {r.kind === 'leaf' ? t('row.leaf') : t('row.pointer')}
                      </>
                    )}
                  </p>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-muted">{t('stat.accesses')}</dt>
        <dd className="m-0 font-semibold">{state.accesses}</dd>
        <dt className="text-muted">{t('stat.pa')}</dt>
        <dd className="m-0 font-mono">{state.pa ?? t('stat.none')}</dd>
      </dl>
    </div>
  );
}
