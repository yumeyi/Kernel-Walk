import type { Change, Shown } from '@/system/diff';
import type { SystemState } from '@/system/engine';
import type { StringKey } from '@/system/strings';
import { KIND_COLOR } from './colors';
import { componentName } from './names';
import { NoteText } from './NoteText';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/** "What changed in this step" and a preview of the next step (detailed view). */
export function Changes({
  changes,
  state,
  next,
  t,
}: {
  changes: readonly Change[];
  state: SystemState;
  next: SystemState | undefined;
  t: T;
}) {
  const show = (v: Shown | null) =>
    v ? (
      'raw' in v ? (
        <span className="font-mono text-[13px]">
          <NoteText text={v.raw} />
          {v.note !== undefined && (
            // no parentheses: a translated note brings its own full-width ones
            <>
              {' · '}
              <NoteText text={v.note} />
            </>
          )}
        </span>
      ) : (
        t(v.key, v.params as Record<string, string | number>)
      )
    ) : (
      t('detail.none')
    );
  return (
    <div className="grid gap-3 rounded-lg border border-border p-3 text-sm sm:grid-cols-[3fr_2fr]">
      <section>
        <h3 className="label mb-1.5">{t('detail.changes')}</h3>
        {changes.length === 0 ? (
          <p className="m-0 text-muted">{t('detail.noChanges')}</p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {changes.map((c, i) => (
              <li key={i} className="leading-6">
                <span className="font-semibold">
                  {c.comp === 'counters' ? t('comp.counters') : componentName(state, c.comp, t)}
                </span>
                <span className="text-muted">
                  {' · '}
                  {t('detail.field', {
                    f: c.counter ? t(`counter.${c.counter}`) : t(`field.${c.field}`),
                  })}
                </span>
                <span className="text-muted line-through decoration-muted/60">{show(c.from)}</span>
                <span aria-hidden> → </span>
                <span className="font-semibold text-accent">{show(c.to)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h3 className="label mb-1.5">{t('detail.next')}</h3>
        {!next ? (
          <p className="m-0 text-muted">{t('detail.end')}</p>
        ) : next.message ? (
          <p className="m-0 flex flex-wrap items-center gap-1.5">
            <span
              className="rounded-full border px-2 py-0.5 text-xs font-semibold"
              style={{
                borderColor: KIND_COLOR[next.message.kind],
                color: KIND_COLOR[next.message.kind],
              }}
            >
              {t(`kind.${next.message.kind}`)}
            </span>
            <code className="rounded bg-text/[0.08] px-1.5 py-0.5 font-mono text-[13px]">
              <NoteText text={next.message.label} />
            </code>
            <span className="text-muted">
              {t('caption.message', {
                from: componentName(next, next.message.path[0]!, t),
                to: componentName(next, next.message.path.at(-1)!, t),
              })}
            </span>
          </p>
        ) : (
          <p className="m-0 text-muted">{t('caption.none')}</p>
        )}
      </section>
    </div>
  );
}
