import { procFill } from '@/components/procColor';
import { usePunctuation } from '@/i18n/I18nProvider';
import { pipeHint, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/** Role names are translated; program names (shell, ls, wc) are shown as they are. */
const ROLES = new Set(['parent', 'child', 'writer', 'reader', 'process']);

export function Stage({ state, t }: { state: State; t: T }) {
  const { withColon } = usePunctuation();
  const pipe = state.pipe;
  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
        {state.procs.map((p, i) => (
          <section
            key={p.name}
            aria-label={ROLES.has(p.name) ? t(`name.${p.name}` as StringKey) : p.name}
            className="rounded-lg border-2 bg-surface px-3 py-2"
            style={{ borderColor: procFill(i) }}
          >
            <h3 className="m-0 flex items-center justify-between text-sm font-semibold">
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-block h-3 w-3 rounded-sm"
                  style={{ background: procFill(i) }}
                />
                {ROLES.has(p.name) ? t(`name.${p.name}` as StringKey) : p.name}
              </span>
              <span
                className={`text-[11px] font-semibold ${p.note === 'blocked' ? 'text-warn' : p.note === 'got-eof' ? 'text-ok' : p.note === 'got-eagain' || p.note === 'got-epipe' ? 'text-err' : 'text-muted'}`}
              >
                {t(`note.${p.note}` as StringKey)}
              </span>
            </h3>
            <p className="label m-0 mt-1">{t('proc.fds')}</p>
            <ul className="m-0 list-none p-0 text-xs tabular-nums">
              {Object.keys(p.fds)
                .map(Number)
                .sort((a, b) => a - b)
                .map((fd) => (
                  <li
                    key={fd}
                    className={
                      p.fds[fd]!.startsWith('pipe') || p.fds[fd]!.startsWith('fifo')
                        ? 'font-semibold text-accent'
                        : 'text-muted'
                    }
                  >
                    {fd} → {t(`fd.${p.fds[fd]}` as StringKey)}
                    {p.nonblock?.includes(fd) && <span className="font-mono"> · O_NONBLOCK</span>}
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
      <section
        aria-label={t('pipe.title')}
        className={`rounded-lg border-2 border-dashed px-3 py-2 ${state.hung ? 'border-err' : 'border-border'}`}
      >
        <h3 className="label m-0 mb-1">{t('pipe.title')}</h3>
        {pipe === null ? (
          <p className="m-0 text-xs text-muted">{t('pipe.none')}</p>
        ) : (
          <>
            {pipe.bytes ? (
              <>
                <p className="m-0 text-xs tabular-nums">
                  {withColon(t('pipe.buffer'))}
                  <strong>
                    {t('pipe.bytes', { used: pipe.bytes.used, cap: pipe.bytes.capacity })}
                  </strong>
                </p>
                <div aria-hidden="true" className="my-1 h-2.5 overflow-hidden rounded bg-surface-2">
                  <div
                    className={`h-full rounded transition-[width] duration-200 ${pipe.bytes.used >= pipe.bytes.capacity ? 'bg-warn' : 'bg-accent'}`}
                    style={{ width: `${(100 * pipe.bytes.used) / pipe.bytes.capacity}%` }}
                  />
                </div>
              </>
            ) : (
              <p className="m-0 text-xs">
                {withColon(t('pipe.buffer'))}
                {pipe.data === '' ? (
                  <strong>{t('pipe.empty')}</strong>
                ) : (
                  <strong className="font-mono">{JSON.stringify(pipe.data)}</strong>
                )}
              </p>
            )}
            <p className="m-0 text-xs">
              {withColon(t('pipe.readers'))}
              <strong>{pipe.readers}</strong> · {withColon(t('pipe.writers'))}
              <strong className={pipe.writers === 0 ? 'text-ok' : ''}>{pipe.writers}</strong>
            </p>
            <p className="m-0 text-[11px] text-muted">{t(pipeHint(pipe))}</p>
          </>
        )}
      </section>
      {state.hung && (
        <p className="m-0 rounded-lg border-2 border-err px-3 py-1.5 text-sm font-semibold text-err">
          {t('hung')}
        </p>
      )}
      <section
        aria-label={t('out.title')}
        className="rounded-lg bg-surface-2 px-3 py-2 font-mono text-xs"
      >
        <h3 className="label m-0 mb-1 font-sans">{t('out.title')}</h3>
        {state.output.length === 0 ? (
          <p className="m-0 text-muted">{t('out.empty')}</p>
        ) : (
          state.output.map((l, i) => <div key={i}>{l}</div>)
        )}
      </section>
    </div>
  );
}
