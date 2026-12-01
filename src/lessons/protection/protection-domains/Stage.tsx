import { RINGS, RUID, TARGETS, TARGET_RING, top, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const RADIUS: Record<number, number> = { 0: 36, 1: 72, 2: 108, 3: 144 };

/** Concentric rings (SVG) plus the domain stack and credentials. Renders `state` only. */
export function Stage({ state, t }: { state: State; t: T }) {
  const cur = top(state);
  const targetKey = (r: number) => TARGETS.find((x) => TARGET_RING[x] === r)!;
  const verdict = state.last;
  return (
    <div className="grid gap-4 text-sm md:grid-cols-2">
      <section aria-label={t('col.rings')} className="flex flex-col gap-2">
        <h3 className="label m-0">{t('col.rings')}</h3>
        <svg
          viewBox="0 0 300 300"
          role="img"
          aria-label={t('diagram.label')}
          className="w-full max-w-xs self-center"
        >
          {[3, 2, 1, 0].map((r) => {
            const active = r === cur.ring;
            const hit = state.lastTarget !== null && TARGET_RING[state.lastTarget] === r;
            return (
              <circle
                key={r}
                cx={150}
                cy={150}
                r={RADIUS[r]}
                strokeWidth={hit ? 4 : 1.5}
                className={`${active ? 'fill-accent/25' : 'fill-surface-2'} ${
                  hit ? (verdict === 'fault' ? 'stroke-err' : 'stroke-ok') : 'stroke-border'
                }`}
              />
            );
          })}
          {RINGS.map((r) => (
            <text
              key={r}
              x={150}
              y={150 - RADIUS[r]! + 17}
              textAnchor="middle"
              className="fill-text text-[10px]"
              fontWeight={r === cur.ring ? 700 : 400}
            >
              {t('ring.label', { n: r })}
            </text>
          ))}
        </svg>
        <ul className="m-0 flex list-none flex-col gap-0.5 p-0 text-xs">
          {RINGS.map((r) => (
            <li key={r} className={r === cur.ring ? 'font-semibold' : 'text-muted'}>
              {t('ring.label', { n: r })} — {t(`ring.${targetKey(r)}` as StringKey)}
            </li>
          ))}
        </ul>
      </section>
      <section aria-label={t('col.state')} className="flex flex-col gap-2">
        <h3 className="label m-0">{t('col.state')}</h3>
        <p className="m-0 text-xs">{t('state.creds', { ruid: RUID, euid: cur.euid })}</p>
        <p className={`m-0 text-xs ${state.faults > 0 ? 'text-err' : 'text-muted'}`}>
          {t('state.faults', { n: state.faults })}
        </p>
        <p className="m-0 text-xs font-semibold">{t('state.stack')}</p>
        <ol className="m-0 flex list-none flex-col-reverse gap-1 p-0">
          {state.stack.map((f, i) => (
            <li
              key={i}
              className={`rounded border px-2 py-1 text-xs ${
                i === state.stack.length - 1
                  ? 'border-accent bg-accent/10'
                  : 'border-border bg-surface'
              }`}
            >
              {t('state.entry', {
                ring: f.ring,
                euid: f.euid,
                name: t(`name.${f.name}` as StringKey),
              })}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
