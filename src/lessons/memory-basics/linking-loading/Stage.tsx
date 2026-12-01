import { useI18n } from '@/i18n/I18nProvider';
import { Metric, MetricGrid } from '@/components/Metric';
import { procFill, procInk } from '@/components/procColor';
import type { LinkState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({ state, t }: { state: LinkState; t: T }) {
  const { withColon } = useI18n();
  const exes = state.files.filter((f) => f.kind === 'exe');
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={t('diagram.label')}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded border border-border p-2">
          <p className="label mb-1">{t('files.title')}</p>
          {state.files.length === 0 ? (
            <p className="m-0 text-xs text-muted">{t('files.none')}</p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
              {state.files.map((f) => (
                <li
                  key={f.name}
                  className={`flex items-center justify-between rounded border px-2 py-1 ${
                    state.focus === f.name ? 'border-accent bg-accent/10' : 'border-border'
                  }`}
                >
                  <span className="font-mono">{f.name}</span>
                  <span className="text-xs text-muted">{t(`kind.${f.kind}` as StringKey)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded border border-border p-2">
          <p className="label mb-1">{t('mem.title')}</p>
          {state.procs.length === 0 ? (
            <p className="m-0 text-xs text-muted">{t('mem.none')}</p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {state.procs.map((p, i) => (
                <li
                  key={p.id}
                  className={`rounded border p-1.5 ${state.focus === p.id ? 'border-accent' : 'border-border'}`}
                >
                  <p className="m-0 mb-1 flex items-center gap-2 text-xs">
                    <span
                      className="rounded px-1.5 font-mono font-semibold"
                      style={{ background: procFill(i), color: procInk(i) }}
                    >
                      {p.id}
                    </span>
                    <span className="font-mono text-muted">{p.program}</span>
                  </p>
                  <ul className="m-0 flex list-none flex-wrap gap-1 p-0 text-xs">
                    {p.segs.map((sg) => (
                      <li
                        key={sg.key}
                        className={`rounded px-1.5 py-0.5 ${
                          sg.shared ? 'bg-ok/20' : 'bg-surface-2'
                        } ${state.focus === sg.key ? 'outline outline-2 outline-accent' : ''}`}
                      >
                        {t(sg.key)} · {t(sg.shared ? 'mem.shared' : 'mem.private')}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {state.got.length > 0 && (
        <div className="rounded border border-border p-2 text-sm">
          <p className="label mb-1">{t(state.got[0]!.via === 'got' ? 'got.title' : 'ptr.title')}</p>
          {state.got.map((g) => (
            <p
              key={g.sym}
              className={`m-0 ${state.focus === `got:${g.sym}` ? 'font-semibold' : ''}`}
            >
              {/* a dlsym() result is a plain function pointer the program keeps, not a GOT slot */}
              <span className="font-mono">
                {g.via === 'got' ? `${g.sym}@got` : `*${g.sym}`}
              </span> →{' '}
              {g.value === 'stub'
                ? t('got.stub')
                : g.value === 'resolved'
                  ? t('got.resolved')
                  : t('got.none')}
            </p>
          ))}
        </div>
      )}
      <MetricGrid>
        <Metric label={t('st.copies')} value={state.libCopies} />
        <Metric
          label={t('st.exe')}
          value={
            exes.length === 0
              ? '—'
              : exes.map((e) => withColon(e.name) + t('kb', { n: e.kb })).join(' · ')
          }
        />
      </MetricGrid>
    </div>
  );
}
