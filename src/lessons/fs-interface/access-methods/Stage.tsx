import { useI18n } from '@/i18n/I18nProvider';
import type { State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

function Row({
  title,
  count,
  read,
  current,
  target,
}: {
  title: string;
  count: number;
  read: ReadonlySet<number>;
  current: number | null;
  target: number | null;
}) {
  return (
    <div>
      <p className="label m-0 mb-1">{title}</p>
      <ul className="m-0 flex list-none flex-wrap gap-[3px] p-0" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => {
          const cls =
            i === current
              ? 'bg-accent'
              : target === i
                ? 'border-ok bg-ok/20'
                : read.has(i)
                  ? 'bg-accent/30'
                  : 'bg-surface-2';
          return (
            <li
              key={i}
              className={`h-3.5 w-3.5 rounded-sm border ${
                i === target ? 'border-2 border-ok' : 'border-border'
              } ${cls}`}
            />
          );
        })}
      </ul>
    </div>
  );
}

const swatch = 'inline-block h-3 w-3 rounded-sm border align-[-2px]';

export function Stage({ state, indexed, t }: { state: State; indexed: boolean; t: T }) {
  const { withColon } = useI18n();
  const cur = state.current;
  return (
    <div className="flex flex-col gap-3 rounded-lg bg-surface px-3 py-3">
      {/* indexed access shows its (still unread) index from the first step */}
      {indexed && state.indexBlocks > 0 && (
        <Row
          title={t('blocks.index', { n: state.indexBlocks })}
          count={state.indexBlocks}
          read={new Set(state.readIndex)}
          current={cur?.kind === 'index' ? cur.block : null}
          target={null}
        />
      )}
      <Row
        title={t('blocks.data', { n: state.dataBlocks })}
        count={state.dataBlocks}
        read={new Set(state.readData)}
        current={cur?.kind === 'data' ? cur.block : null}
        target={state.targetBlock}
      />
      <p className="m-0 flex flex-wrap gap-x-4 text-xs text-muted">
        <span className="inline-flex items-center gap-1">
          <span aria-hidden="true" className={`${swatch} border-border bg-accent/30`} />
          {t('legend.read')}
        </span>
        <span className="inline-flex items-center gap-1">
          <span aria-hidden="true" className={`${swatch} border-border bg-accent`} />
          {t('legend.current')}
        </span>
        <span className="inline-flex items-center gap-1">
          <span aria-hidden="true" className={`${swatch} border-2 border-ok bg-ok/20`} />
          {t('legend.target')}
        </span>
        <span className="ml-auto tabular-nums">
          {withColon(t('cmp.reads'))}
          {state.reads}
        </span>
      </p>
    </div>
  );
}
