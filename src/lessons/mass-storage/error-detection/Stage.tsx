import { useI18n } from '@/i18n/I18nProvider';
import type { CodeState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

interface Props {
  state: CodeState;
  /** Final codeword layout (length and labels), independent of the current step. */
  layout: { length: number; labels: string[]; sent: string };
  dataBits: string;
  onToggleData: (i: number) => void;
  onToggleFlip: (i: number) => void;
  flips: number[];
  full: boolean;
  t: T;
}

export function Stage({
  state,
  layout,
  dataBits,
  onToggleData,
  onToggleFlip,
  flips,
  full,
  t,
}: Props) {
  const { withColon } = useI18n();
  // Until the codeword exists, show what has been sent so far; once received, show the flipped bits.
  const shown = state.received || state.sent || '';
  const verdictTone =
    state.verdict === 'ok' || state.verdict === 'corrected'
      ? 'text-ok'
      : state.verdict === 'detected' || state.verdict === 'uncorrectable'
        ? 'text-warn'
        : state.verdict === 'none'
          ? 'text-muted'
          : 'text-err';
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={t('diagram.label')}>
      <div>
        <p className="label mb-1">{t('in.data')}</p>
        <div className="flex flex-wrap gap-1">
          {[...dataBits].map((b, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={b === '1'}
              aria-label={`d${i + 1}`}
              className={`h-9 w-9 rounded border font-mono text-base font-semibold ${
                b === '1' ? 'border-accent bg-accent/15' : 'border-border bg-surface'
              }`}
              onClick={() => onToggleData(i)}
            >
              {b}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="label mb-1">
          {t('bits.sent')} · <span className="font-normal text-muted">{t('in.flips')}</span>
        </p>
        {full && (
          <p className="m-0 mb-1 text-xs text-warn">{t('flips.full', { n: flips.length })}</p>
        )}
        <div className="flex flex-wrap gap-1">
          {Array.from({ length: layout.length }, (_, i) => {
            const v = shown[i];
            const flipped = state.flips.includes(i);
            const planned = flips.includes(i);
            const label = layout.labels[i] ?? `${i + 1}`;
            // Hamming words: show the position number used in the explanations (P0 = 0 with SEC-DED)
            const position = state.mode === 'hamming' ? (layout.length === 8 ? i : i + 1) : i + 1;
            return (
              <div key={i} className="flex flex-col items-center">
                <button
                  type="button"
                  aria-pressed={planned}
                  aria-label={t('bits.label', {
                    i: position,
                    name: label,
                    v: v ?? '–',
                    flipped: planned ? t('bits.flipped') : '',
                  })}
                  className={`h-9 w-9 rounded border font-mono text-base font-semibold transition-colors duration-200 ${
                    flipped
                      ? 'border-err bg-err/20 text-err'
                      : planned
                        ? 'border-err/60 border-dashed'
                        : 'border-border bg-surface'
                  } ${state.focus.includes(i) ? 'ring-2 ring-accent ring-offset-1 ring-offset-bg' : ''}`}
                  onClick={() => onToggleFlip(i)}
                >
                  {v ?? '·'}
                </button>
                <span className="mt-0.5 font-mono text-[0.65rem] text-muted">{label}</span>
                {state.mode === 'hamming' && (
                  <span className="font-mono text-[0.6rem] text-muted" aria-hidden="true">
                    {position}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {state.reg !== null && (
        <p className="m-0 text-sm">
          {withColon(t('reg.title'))}
          <span className="font-mono font-semibold">{state.reg}</span>
        </p>
      )}
      {state.syndrome !== null && (
        <p className="m-0 text-sm">
          {withColon(t('syn.title'))}
          <span className="font-mono font-semibold">{state.syndrome}</span>
        </p>
      )}
      {state.repaired !== null && (
        <p className="m-0 text-sm">
          {withColon(t('repaired.title'))}
          <span className="font-mono font-semibold">{state.repaired}</span>
        </p>
      )}
      {state.verdict !== 'none' && (
        <p className={`m-0 text-sm font-semibold ${verdictTone}`}>
          {withColon(t('verdict.title'))}
          {t(`verdict.${state.verdict}` as StringKey, { n: state.flips.length })}
        </p>
      )}
    </div>
  );
}
