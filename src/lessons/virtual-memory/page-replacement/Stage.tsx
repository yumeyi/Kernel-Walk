import { useRef } from 'react';
import { ScrollArea } from '@/components/ScrollArea';
import { useScrollIntoView } from '@/components/scrollLayout';
import { delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { agingKey, HISTORY_BITS, type Algorithm, type PageState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const CELL = 'h-7 w-8 min-w-8 px-0 text-center font-mono text-xs';

/** Classic frame-contents table: one column per reference processed so far. */
export function FrameTable({
  states,
  refs,
  frames,
  current,
  t,
}: {
  /** states[i] is the state after reference i (index 0 = initial state). */
  states: readonly PageState[];
  refs: readonly { page: number; write: boolean }[];
  frames: number;
  current: number;
  t: T;
}) {
  const shown = Math.min(current, refs.length);
  const box = useRef<HTMLDivElement>(null);
  // A long reference string scrolls sideways on a phone; keep the current reference in view.
  useScrollIntoView(box, '[data-current]', [shown, refs.length]);
  return (
    <ScrollArea ref={box} label={t('table.label')}>
      <table className="border-collapse text-xs" aria-label={t('table.label')}>
        <tbody>
          <tr>
            <th scope="row" className="pr-2 text-left font-medium text-muted">
              {t('table.refs')}
            </th>
            {refs.map((r, i) => (
              <td
                key={i}
                data-current={i === shown - 1 || undefined}
                className={`${CELL} ${i === shown - 1 ? 'rounded bg-accent/20 font-bold' : ''} ${i >= shown ? 'text-muted/50' : ''}`}
              >
                {r.page}
                {r.write ? 'w' : ''}
              </td>
            ))}
          </tr>
          {Array.from({ length: frames }, (_, f) => (
            <tr key={f}>
              <th scope="row" className="whitespace-nowrap pr-2 text-left font-medium text-muted">
                {t('table.frame', { n: f })}
              </th>
              {refs.map((_, i) => {
                if (i >= shown) return <td key={i} className={CELL} />;
                const st = states[i + 1]!;
                const slot = st.frames[f];
                const touched = st.frame === f;
                return (
                  <td
                    key={i}
                    className={`${CELL} border border-border ${
                      touched && st.fault
                        ? 'bg-err/15 font-bold text-err'
                        : touched
                          ? 'bg-ok/15 font-bold text-ok'
                          : ''
                    }`}
                  >
                    {slot ? slot.page : ''}
                  </td>
                );
              })}
            </tr>
          ))}
          <tr>
            <th scope="row" className="pr-2 text-left font-medium text-muted">
              {t('table.fault')}
            </th>
            {refs.map((_, i) => (
              <td key={i} className={`${CELL} font-bold text-err`}>
                {i < shown && states[i + 1]!.fault ? '✗' : ''}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </ScrollArea>
  );
}

const bits = (n: number) => n.toString(2).padStart(HISTORY_BITS, '0');

export function FrameDetails({
  state,
  prev,
  algorithm,
  t,
}: {
  state: PageState;
  prev?: PageState;
  algorithm: Algorithm;
  t: T;
}) {
  const showHand = algorithm === 'clock' || algorithm === 'esc';
  const extra: {
    key: StringKey;
    value: (s: NonNullable<PageState['frames'][number]>) => string;
  } | null =
    algorithm === 'fifo'
      ? { key: 'detail.loaded', value: (s) => String(s.loaded + 1) }
      : algorithm === 'lru'
        ? { key: 'detail.last', value: (s) => String(s.last + 1) }
        : algorithm === 'lfu' || algorithm === 'mfu'
          ? { key: 'detail.count', value: (s) => String(s.count) }
          : algorithm === 'arb'
            ? { key: 'detail.history', value: (s) => bits(s.history) }
            : null;
  const showBits = algorithm === 'clock' || algorithm === 'esc' || algorithm === 'arb';
  return (
    <div className="flex flex-col gap-2">
      <p className="label m-0">{t('detail.title')}</p>
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="text-left text-muted">
            <th className="py-1 pr-2 font-medium">{t('detail.frame')}</th>
            <th className="py-1 pr-2 font-medium">{t('detail.page')}</th>
            {showBits && <th className="py-1 pr-2 font-medium">{t('detail.ref')}</th>}
            {(algorithm === 'esc' || state.frames.some((s) => s?.dirty)) && (
              <th className="py-1 pr-2 font-medium">{t('detail.dirty')}</th>
            )}
            {extra && <th className="py-1 pr-2 font-medium">{t(extra.key)}</th>}
            {algorithm === 'arb' && <th className="py-1 font-medium">{t('detail.compare')}</th>}
          </tr>
        </thead>
        <tbody>
          {state.frames.map((s, i) => {
            const ps = prev?.frames[i];
            const ch =
              prev !== undefined &&
              (ps?.page !== s?.page ||
                ps?.dirty !== s?.dirty ||
                ps?.ref !== s?.ref ||
                // the algorithm's own column (loaded / last used / count / history)
                (extra !== null && !!ps && !!s && extra.value(ps) !== extra.value(s)));
            return (
              <tr
                key={i}
                className={`border-t border-border/60 ${state.frame === i ? 'bg-accent/10' : ''} ${delta(ch)}`}
              >
                <td className="py-1 pr-2 font-mono">
                  {showHand && state.hand === i && (
                    <span
                      title={t('detail.hand')}
                      aria-label={t('detail.hand')}
                      className="mr-1 text-accent"
                    >
                      ►
                    </span>
                  )}
                  {/* frames are numbered from 0, as in the other lessons */}
                  {i}
                </td>
                <td className="py-1 pr-2 font-mono">
                  {s ? s.page : <span className="font-sans text-muted">{t('detail.free')}</span>}
                </td>
                {showBits && <td className="py-1 pr-2 font-mono">{s ? s.ref : ''}</td>}
                {(algorithm === 'esc' || state.frames.some((x) => x?.dirty)) && (
                  <td className="py-1 pr-2 font-mono">{s ? (s.dirty ? 1 : 0) : ''}</td>
                )}
                {extra && <td className="py-1 pr-2 font-mono">{s ? extra.value(s) : ''}</td>}
                {/* what the next victim choice compares: R counted in as the newest bit */}
                {algorithm === 'arb' && (
                  <td className="py-1 font-mono">{s ? bits(agingKey(s)) : ''}</td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {state.evicted && (
        <p className="m-0 text-xs text-muted">
          {t(state.evicted.dirty ? 'evicted.dirty' : 'evicted.clean', { page: state.evicted.page })}
        </p>
      )}
      <DeltaLegend />
    </div>
  );
}
