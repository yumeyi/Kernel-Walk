import { procFill } from '@/components/procColor';
import { useI18n } from '@/i18n/I18nProvider';
import {
  LIMITS,
  cowInUse,
  freeSlots,
  isLive,
  liveCount,
  writeAmplification,
  type CowState,
  type LfsState,
  type State,
} from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

function Tree({ s, id, depth }: { s: CowState; id: number; depth: number }) {
  const b = s.blocks[id];
  if (!b) return null;
  return (
    <li>
      <span
        className={`inline-flex items-center gap-1 rounded border-l-4 bg-surface-2 px-1.5 font-mono text-xs ${s.touched.includes(id) ? 'ring-2 ring-accent' : ''}`}
        style={{ borderLeftColor: procFill(id) }}
      >
        {b.label} <span className="text-muted">#{id}</span>
      </span>
      {b.children.length > 0 && (
        <ul className="m-0 list-none pl-5">
          {b.children.map((c) => (
            <Tree key={c} s={s} id={c} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

function Cow({ s, t }: { s: CowState; t: T }) {
  const roots = [
    { label: t('tree.live'), root: s.live },
    ...s.snapshots.map((x) => ({ label: t('tree.snapshot', { n: x.n }), root: x.root })),
  ];
  return (
    <div className="flex flex-col gap-3 text-sm">
      <dl className="m-0 grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-border px-3 py-1.5">
          <dt className="text-[11px] text-muted">{t('stat.inuse')}</dt>
          <dd className="m-0 text-lg font-semibold tabular-nums">{cowInUse(s)}</dd>
        </div>
        <div className="rounded-lg border border-border px-3 py-1.5">
          <dt className="text-[11px] text-muted">{t('stat.written')}</dt>
          <dd className="m-0 text-lg font-semibold tabular-nums">{s.written}</dd>
        </div>
      </dl>
      <div className="grid gap-2 sm:grid-cols-2">
        {roots.map((r, i) => (
          <section key={i} aria-label={r.label} className="rounded-lg bg-surface px-3 py-2">
            <h3 className="label m-0 mb-1">{r.label}</h3>
            <ul className="m-0 list-none p-0">
              <Tree s={s} id={r.root} depth={0} />
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function Lfs({ s, t }: { s: LfsState; t: T }) {
  const { withColon } = useI18n();
  const touched = new Set(s.touched.map(([a, b]) => `${a}.${b}`));
  return (
    <div className="flex flex-col gap-3 text-sm">
      <dl className="m-0 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(
          [
            ['stat.user', s.userWrites],
            ['stat.total', s.totalWrites],
            ['stat.wa', writeAmplification(s).toFixed(2)],
            ['stat.free', freeSlots(s).length],
          ] as [StringKey, string | number][]
        ).map(([k, v]) => (
          <div key={k} className="rounded-lg border border-border px-3 py-1.5">
            <dt className="text-[11px] text-muted">{t(k)}</dt>
            <dd className="m-0 text-lg font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="rounded-lg bg-surface px-3 py-2">
        <p className="label m-0 mb-1">{t('seg.title')}</p>
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {s.segments.map((seg, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className="w-28 text-[11px] text-muted">
                {t('seg.util', { i, live: liveCount(s, i) })}
              </span>
              {seg.map((x, j) => {
                const live = isLive(s, i, j);
                return (
                  <span
                    key={j}
                    className={`flex h-8 w-14 items-center justify-center rounded border text-[11px] font-mono ${
                      !x
                        ? 'border-dashed border-border text-muted'
                        : live
                          ? 'border-accent bg-accent/15'
                          : 'border-border bg-muted/30 text-muted line-through'
                    } ${touched.has(`${i}.${j}`) ? 'ring-2 ring-accent' : ''}`}
                    title={x ? t(live ? 'seg.live' : 'seg.dead') : t('seg.free')}
                  >
                    {x ? `f${x.file}.${x.blk}${x.ver > 1 ? `v${x.ver}` : ''}` : '·'}
                  </span>
                );
              })}
            </li>
          ))}
        </ul>
        <p className="m-0 mt-1 text-xs text-muted">
          {withColon(t('stat.cleaned'))}
          {s.cleaned} · {t('seg.totalSlots', { n: LIMITS.segments * LIMITS.perSegment })}
        </p>
      </div>
    </div>
  );
}

export function Stage({ state, t }: { state: State; t: T }) {
  return state.mode === 'cow' ? <Cow s={state} t={t} /> : <Lfs s={state} t={t} />;
}
