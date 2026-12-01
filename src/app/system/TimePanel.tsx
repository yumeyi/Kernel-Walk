import { useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { COUNTERS, type CpuMode, type CounterId, type SystemTrace } from '@/system/engine';
import { formatBytes, formatElapsed, formatNs } from '@/system/format';
import type { StringKey } from '@/system/strings';
import { NoteText } from './NoteText';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const MODE_BG: Record<CpuMode, string> = {
  off: 'bg-border',
  firmware: 'bg-warn',
  user: 'bg-ok',
  kernel: 'bg-accent',
  idle: 'bg-surface-2',
  guest: 'bg-[rgb(var(--badge-explorer))]',
};
const LEGEND: CpuMode[] = ['user', 'guest', 'kernel', 'idle', 'firmware', 'off'];
const BYTES = new Set<CounterId>(['dmaBytes', 'copyBytes']);

/** Per-CPU timeline drawn to scale, step durations, and cumulative counters (detailed view). */
export function TimePanel({
  trace,
  index,
  onSeek,
  t,
}: {
  trace: SystemTrace;
  index: number;
  onSeek: (i: number) => void;
  t: T;
}) {
  const { joinList } = useI18n();
  const [logScale, setLogScale] = useState(true);
  const state = trace[index]!.state;
  const prevCounters = index > 0 ? trace[index - 1]!.state.counters : undefined;
  const cores = state.cores;
  const modesUsed = new Set(trace.flatMap((s) => s.state.cpus.map((c) => c.mode)));
  return (
    <div className="flex flex-col gap-5 text-sm">
      <section>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <h2 className="label m-0">{t('time.title')}</h2>
          <div className="flex gap-1" role="group" aria-label={t('time.scale')}>
            <button
              type="button"
              className={`btn px-2 py-0.5 text-[11px] ${logScale ? 'border-accent bg-accent/10 text-accent' : ''}`}
              aria-pressed={logScale}
              onClick={() => setLogScale(true)}
            >
              {t('time.log')}
            </button>
            <button
              type="button"
              className={`btn px-2 py-0.5 text-[11px] ${!logScale ? 'border-accent bg-accent/10 text-accent' : ''}`}
              aria-pressed={!logScale}
              onClick={() => setLogScale(false)}
            >
              {t('time.linear')}
            </button>
          </div>
        </div>
        <p className="m-0 mb-2 text-muted">
          {t('time.elapsed', { t: formatElapsed(state.timeNs), s: formatNs(state.stepNs) })}
        </p>
        {Array.from({ length: cores }, (_, c) => {
          const summary = LEGEND.filter((m) => modesUsed.has(m))
            .map((m) => {
              const ns = trace
                .filter((s) => s.state.cpus[c]!.mode === m)
                .reduce((sum, s) => sum + s.state.stepNs, 0);
              return ns > 0 ? `${t(`mode.${m}`)} ${formatNs(ns)}` : null;
            })
            .filter((x): x is string => x !== null);
          return (
            <div key={c} className="mb-2">
              <p className="m-0 mb-1 text-xs font-semibold">CPU {c}</p>
              <div
                role="img"
                aria-label={t('time.bar', { n: c, summary: joinList(summary) })}
                className="flex h-6 w-full overflow-hidden rounded border border-border"
              >
                {trace.map((s, i) =>
                  s.state.stepNs > 0 ? (
                    <div
                      key={i}
                      title={`${t('time.stepItem', { i: i + 1 })} · ${t(s.state.cpus[c]!.running)} · ${formatNs(s.state.stepNs)}`}
                      className={`${MODE_BG[s.state.cpus[c]!.mode]} border-r border-surface ${
                        i === index ? 'outline outline-2 -outline-offset-2 outline-text' : ''
                      } ${i > index ? 'opacity-35' : ''}`}
                      style={{
                        flexGrow: logScale
                          ? Math.max(0.5, Math.log10(Math.max(1, s.state.stepNs)))
                          : s.state.stepNs,
                        flexBasis: 0,
                        minWidth: 3,
                      }}
                    />
                  ) : null,
                )}
              </div>
            </div>
          );
        })}
        <ul className="m-0 mt-1 flex list-none flex-wrap gap-3 p-0 text-xs text-muted">
          {LEGEND.filter((m) => modesUsed.has(m)).map((m) => (
            <li key={m} className="flex items-center gap-1">
              <span
                aria-hidden
                className={`inline-block h-3 w-3 rounded-sm border border-border ${MODE_BG[m]}`}
              />
              {t(`mode.${m}`)}
            </li>
          ))}
        </ul>
        <p className="m-0 mt-2 text-xs text-muted">{t(logScale ? 'time.note.log' : 'time.note')}</p>
      </section>

      <section>
        <h2 className="mb-2 text-xs font-medium text-muted">{t('counter.title')}</h2>
        <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1">
          {COUNTERS.map((k) => {
            const v = state.counters[k];
            const changed = prevCounters ? prevCounters[k] !== v : v > 0;
            return (
              <div key={k} className="contents">
                <dt className={changed ? 'font-semibold' : 'text-muted'}>{t(`counter.${k}`)}</dt>
                <dd
                  className={`m-0 text-right tabular-nums ${changed ? 'font-semibold text-accent' : ''}`}
                >
                  {BYTES.has(k) ? formatBytes(v) : v}
                </dd>
              </div>
            );
          })}
        </dl>
      </section>

      <section>
        <h2 className="label mb-2">{t('time.steps')}</h2>
        <ol className="m-0 flex list-none flex-col p-0">
          {trace.map((s, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => onSeek(i)}
                aria-current={i === index ? 'step' : undefined}
                className={`flex w-full items-baseline gap-2 rounded-md px-2 py-0.5 text-left transition-colors hover:bg-surface-2 ${
                  i === index ? 'bg-accent/10 font-semibold' : ''
                }`}
              >
                <span className="w-14 shrink-0 text-xs text-muted">
                  {t('time.stepItem', { i: i + 1 })}
                </span>
                <span className="w-16 shrink-0 text-right tabular-nums">
                  {formatNs(s.state.stepNs)}
                </span>
                <span className="min-w-0 truncate font-mono text-xs text-muted">
                  {s.state.message ? <NoteText text={s.state.message.label} /> : ''}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
