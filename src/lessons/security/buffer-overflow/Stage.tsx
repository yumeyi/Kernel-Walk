import { usePunctuation } from '@/i18n/I18nProvider';
import { ADDR, valueHex, type State, type WordId } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const REGION: Record<WordId, StringKey> = {
  buf0: 'stack.buf0',
  buf1: 'stack.buf1',
  rbp: 'stack.rbp',
  ret: 'stack.ret',
  caller: 'stack.caller',
};
/** Row colours; an overwritten row (other than buf) takes the error colours instead, never both. */
const TONE: Record<WordId, string> = {
  buf0: 'border-accent bg-accent/10',
  buf1: 'border-accent bg-accent/10',
  rbp: 'border-warn bg-warn/10',
  ret: 'border-border bg-surface-2',
  caller: 'border-border bg-surface',
};

const printable = (b: number) => (b >= 0x21 && b <= 0x7e ? String.fromCharCode(b) : '·');

/** The frame as rows of 8 bytes, highest address on top. Renders `state` only. */
export function Stage({ state, t, input }: { state: State; t: T; input: string }) {
  const { withColon } = usePunctuation();
  const rows = [...state.words].reverse();
  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-xs text-muted">
        {withColon(t('input.label', { n: state.input.length }))}
        {input}
      </p>
      <div role="group" aria-label={t('stack.label')} className="flex flex-col gap-1.5">
        <p className="m-0 text-[11px] text-muted">{t('stack.higher')}</p>
        {rows.map((w) => {
          const hit = state.written === w.id;
          const isBuf = w.id === 'buf0' || w.id === 'buf1';
          return (
            <div
              key={w.id}
              className={`rounded-lg border-2 px-2 py-1.5 ${
                w.corrupt && !isBuf ? 'border-err bg-err/10' : TONE[w.id]
              } ${hit ? 'ring-2 ring-accent' : ''}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="font-semibold">
                  {t(REGION[w.id])}
                  {w.corrupt && !isBuf && (
                    <span className="ml-2 font-normal text-err">⚠ {t('stack.corrupt')}</span>
                  )}
                </span>
                <span className="font-mono text-muted">0x{(ADDR.buf + w.off).toString(16)}</span>
              </div>
              <div className="mt-1 flex gap-1 font-mono text-xs">
                {w.bytes.map((b, i) => (
                  <span
                    key={i}
                    className="flex w-9 flex-col items-center rounded bg-bg/60 py-0.5"
                    title={`0x${b.toString(16).padStart(2, '0')}`}
                  >
                    <span>{b.toString(16).padStart(2, '0')}</span>
                    <span className="text-[10px] text-muted">{printable(b)}</span>
                  </span>
                ))}
              </div>
              {w.id === 'ret' && (
                <p className="m-0 mt-1 text-[11px] text-muted tabular-nums">
                  {t('stack.value', { value: valueHex(w.bytes) })}
                </p>
              )}
            </div>
          );
        })}
      </div>
      <p className="m-0 text-sm">
        <span className="text-xs text-muted">{withColon(t('cpu.label'))}</span>
        {state.pc === 'fault' ? (
          // a sentence, not a function name: keep it out of the monospace font
          <span className="font-semibold text-err">{t('pc.fault')}</span>
        ) : (
          <span className={`font-mono ${state.pc === 'unlock' ? 'font-semibold text-err' : ''}`}>
            {t(`pc.${state.pc}` as StringKey)}
          </span>
        )}
        {state.pc === 'unlock' && (
          <span className="ml-1 font-semibold text-err">{t('pc.hijacked')}</span>
        )}
      </p>
    </div>
  );
}
