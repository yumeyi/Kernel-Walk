import { changed, delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { useI18n } from '@/i18n/I18nProvider';
import { redo, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const BAD = new Set(['dangling', 'leak', 'garbage']);

export function Stage({ state, prev, t }: { state: State; prev?: State; t: T }) {
  const { withColon } = useI18n();
  const blocks: ['inode' | 'bitmap' | 'data', boolean][] = [
    ['inode', state.home.inode],
    ['bitmap', state.home.bitmap],
    ['data', state.home.data],
  ];
  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="rounded-lg bg-surface px-3 py-2">
        <p className="label m-0 mb-1">{t('home.title')}</p>
        <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0">
          {blocks.map(([id, isNew]) => (
            <li
              key={id}
              className={`rounded-lg border-2 px-2 py-2 text-center ${isNew ? 'border-ok bg-ok/10' : 'border-border bg-surface-2'} ${delta(changed(prev, state, (s) => s.home[id]))}`}
            >
              <p className="m-0 font-semibold">{t(`home.${id}` as StringKey)}</p>
              <p className={`m-0 text-xs ${isNew ? 'text-ok' : 'text-muted'}`}>
                {isNew ? t('home.new') : t('home.old')}
              </p>
            </li>
          ))}
        </ul>
      </div>
      {state.mode !== 'none' && (
        <div className="rounded-lg bg-surface px-3 py-2">
          <p className="label m-0 mb-1">{t('log.title')}</p>
          {state.log.length === 0 ? (
            <p className="m-0 text-xs text-muted">{t('log.empty')}</p>
          ) : (
            <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0 text-xs">
              {state.log.map((e, i) => (
                <li
                  key={i}
                  className={`rounded border px-2 py-1 ${e === 'commit' ? 'border-ok font-semibold text-ok' : 'border-accent/60'} ${delta(prev !== undefined && i >= prev.log.length)}`}
                >
                  {t(`log.${e}` as StringKey)}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div
        className={`rounded-lg border-2 px-3 py-2 ${state.crashed && state.phase === 'crash' ? 'border-err' : BAD.has(state.verdict) ? 'border-warn' : 'border-ok'} ${delta(changed(prev, state, (s) => `${s.verdict}-${s.recoveryReads}`))}`}
      >
        <p className="label m-0">{t('verdict.title')}</p>
        <p className={`m-0 font-semibold ${BAD.has(state.verdict) ? 'text-warn' : 'text-ok'}`}>
          {t(`verdict.${state.verdict}` as StringKey)}
        </p>
        {/* mid-checkpoint the home blocks disagree, but a committed log can redo what it holds */}
        {BAD.has(state.verdict) && redo(state) && (
          <p className="m-0 text-xs text-muted">
            {t(redo(state) === 'full' ? 'verdict.redoable' : 'verdict.redoMeta')}
          </p>
        )}
        <p className="m-0 mt-1 text-xs text-muted">
          {withColon(t('cost.title'))}
          {state.recoveryReads === null
            ? t('cost.none')
            : t('cost.blocks', { n: state.recoveryReads })}
        </p>
      </div>
      <DeltaLegend />
    </div>
  );
}
