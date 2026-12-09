import { useI18n } from '@/i18n/I18nProvider';
import { changed, delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { frameBits, toBinary, type PagingInput, type PagingState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

type Tone = 'page' | 'offset' | 'frame' | 'off' | 'err';

const TONE: Record<Tone, string> = {
  err: 'border-err bg-err/10 text-err',
  page: 'border-accent bg-accent/15',
  offset: 'border-border bg-surface-2',
  frame: 'border-ok bg-ok/15',
  off: 'border-dashed border-border text-muted',
};

function Field({ text, tone, caption }: { text: string; tone: Tone; caption: string }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <span className={`rounded border px-1.5 py-1 font-mono text-sm tracking-wider ${TONE[tone]}`}>
        {text}
      </span>
      <span className="text-[10px] text-muted">{caption}</span>
    </div>
  );
}

function Arrow({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`self-center px-1 text-lg transition-colors ${on ? 'text-accent' : 'text-border'}`}
    >
      →
    </span>
  );
}

/**
 * The translation as one left-to-right flow: split the logical address, look the page number up
 * in the page table, and rebuild the physical address from the frame number and the same offset.
 * Parts the current step has not reached yet stay dashed.
 */
function Flow({ input, state, t }: { input: PagingInput; state: PagingState; t: T }) {
  const { logicalBits, offsetBits } = input;
  const pageBits = logicalBits - offsetBits;
  const fBits = frameBits(input);
  // An out-of-range address is trapped before it is split (it does not fit the p|d fields).
  const split = state.page !== null && state.offset !== null && state.stage !== 'range';
  const looked =
    state.stage === 'lookup' || state.stage === 'translated' || state.stage === 'fault';
  const done = state.physical !== null;
  // An out-of-range address traps before the page table is read (Fix16 M-U14-01): the error is
  // marked on the logical address, and the page table stays unreached.
  const range = state.stage === 'range';
  const lookupText =
    state.stage === 'fault'
      ? t('flow.fault')
      : looked && state.frame !== null
        ? t('flow.frame', { f: state.frame })
        : t('flow.pending');
  const lookupTone =
    state.stage === 'fault'
      ? 'border-err bg-err/10'
      : looked
        ? 'border-accent bg-accent/10'
        : 'border-dashed border-border text-muted';
  return (
    <div className="flex flex-col gap-1" role="group" aria-label={t('flow.label')}>
      <div className="flex flex-wrap items-end gap-1">
        <div>
          <p className="label mb-1">{t('bits.logical')}</p>
          {range && state.address !== null ? (
            <Field
              text={String(state.address)}
              tone="err"
              caption={t('flow.rangeAt', { a: state.address, bits: logicalBits })}
            />
          ) : (
            <div className="flex gap-1">
              <Field
                text={split ? toBinary(state.page!, pageBits) : '·'.repeat(pageBits)}
                tone={split ? 'page' : 'off'}
                caption={split ? `${t('bits.page')} = ${state.page}` : t('bits.page')}
              />
              <Field
                text={split ? toBinary(state.offset!, offsetBits) : '·'.repeat(offsetBits)}
                tone={split ? 'offset' : 'off'}
                caption={split ? `${t('bits.offset')} = ${state.offset}` : t('bits.offset')}
              />
            </div>
          )}
        </div>
        <Arrow on={split} />
        <div className="flex flex-col items-center gap-0.5">
          <p className="label mb-1">{t('pt.title')}</p>
          <span className={`rounded border px-2 py-1 text-xs ${lookupTone}`}>
            {/* not font-mono: the zh label is Chinese (L-paging-09) */}
            <span>{t('flow.lookup', { p: split ? state.page! : 'p' })}</span>
            {' → '}
            {lookupText}
          </span>
          <span className="text-[10px] text-transparent" aria-hidden="true">
            .
          </span>
        </div>
        <Arrow on={done} />
        <div>
          <p className="label mb-1">
            {t('bits.physical')}
            {done && (
              <span className="ml-1 normal-case">
                ({t('bits.total', { n: fBits + offsetBits })})
              </span>
            )}
          </p>
          <div className="flex gap-1">
            <Field
              text={done ? toBinary(state.frame!, fBits) : '·'.repeat(fBits)}
              tone={done ? 'frame' : 'off'}
              caption={done ? `${t('bits.frame')} = ${state.frame}` : t('bits.frame')}
            />
            <Field
              text={done ? toBinary(state.offset!, offsetBits) : '·'.repeat(offsetBits)}
              tone={done ? 'offset' : 'off'}
              caption={done ? `${t('bits.offset')} = ${state.offset}` : t('bits.offset')}
            />
          </div>
        </div>
      </div>
      {done && <p className="m-0 text-[11px] text-muted">{t('flow.copy')}</p>}
    </div>
  );
}

export function Stage({
  input,
  state,
  prev,
  t,
}: {
  input: PagingInput;
  state: PagingState;
  prev?: PagingState;
  t: T;
}) {
  const { joinList } = useI18n();
  const { logicalBits, table, frames } = input;
  const inRange = state.address !== null && state.address < 2 ** logicalBits;
  const owners = Array.from({ length: frames }, () => [] as number[]);
  table.forEach((e, p) => {
    if (e.valid) owners[e.frame]!.push(p);
  });
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={t('diagram.label')}>
      {state.address !== null && <Flow input={input} state={state} t={t} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="label mb-1">{t('pt.title')}</p>
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-1 pr-2 font-medium">{t('pt.page')}</th>
                <th className="py-1 pr-2 font-medium">{t('pt.valid')}</th>
                <th className="py-1 font-medium">{t('pt.frame')}</th>
              </tr>
            </thead>
            <tbody>
              {table.map((e, p) => {
                const on = inRange && state.page === p && state.stage !== 'idle';
                const bad = on && state.stage === 'fault';
                return (
                  <tr
                    key={p}
                    aria-current={on ? 'true' : undefined}
                    className={`border-t border-border/60 ${
                      bad ? 'bg-err/15' : on ? 'bg-accent/15 font-semibold' : ''
                    }`}
                  >
                    <td className="py-1 pr-2 font-mono">{p}</td>
                    <td className="py-1 pr-2 font-mono">{e.valid ? 1 : 0}</td>
                    <td className="py-1 font-mono">{e.valid ? e.frame : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div>
          <p className="label mb-1">{t('mem.title')}</p>
          <ol className="m-0 flex list-none flex-col gap-0.5 p-0 text-xs">
            {owners.map((pages, f) => {
              const target = state.frame === f && state.physical !== null;
              return (
                <li
                  key={f}
                  className={`flex items-center gap-2 rounded border px-2 py-0.5 ${
                    target ? 'border-ok bg-ok/15 font-semibold' : 'border-border'
                  } ${delta(changed(prev, state, (s) => s.frame === f && s.physical !== null))}`}
                >
                  <span className="w-14 text-muted">{t('mem.frame', { n: f })}</span>
                  <span>
                    {pages.length ? (
                      joinList(pages.map((p) => t('mem.page', { n: p })))
                    ) : (
                      <span className="font-sans text-muted">{t('mem.free')}</span>
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <div>
        <p className="label mb-1">{t('res.title')}</p>
        {state.results.length === 0 ? (
          <span className="text-xs text-muted">{t('res.none')}</span>
        ) : (
          <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0 text-xs">
            {state.results.map((r, i) => (
              <li
                key={i}
                className={`rounded px-1.5 py-0.5 tabular-nums ${r.outcome === 'ok' ? 'bg-ok/15' : 'bg-err/15'} ${delta(prev !== undefined && i >= prev.results.length)}`}
              >
                {t(`res.${r.outcome}` as StringKey, { a: r.address, pa: r.physical ?? 0 })}
              </li>
            ))}
          </ul>
        )}
      </div>
      <DeltaLegend />
    </div>
  );
}
