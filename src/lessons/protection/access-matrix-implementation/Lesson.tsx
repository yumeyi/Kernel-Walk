import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import {
  COMPARE,
  DOMAINS,
  IMPLS,
  MATRIX,
  OBJECTS,
  QUESTIONS,
  cost,
  examined,
  groupsOf,
  type Impl,
  type Question,
} from './model';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

export default function AccessMatrixImplementationLesson() {
  const { tl } = useI18n();
  const t = useLessonStrings(strings);
  const [impl, setImpl] = useLessonParam<Impl>('impl', 'acl', IMPLS);
  const [q, setQ] = useLessonParam<Question>('q', 'who', QUESTIONS);
  const groups = groupsOf(impl);
  const hit = new Set(examined(impl, q));
  const c = cost(impl, q);
  const groupTitle = (id: string, title: string) =>
    id === 'table'
      ? t('group.global')
      : id.startsWith('keys:')
        ? `🔑 ${title}`
        : id.startsWith('lock:')
          ? `🔒 ${title}`
          : title;

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('impl.label')}
        value={impl}
        onChange={(v) => setImpl(v as Impl)}
        scenarios={IMPLS.map((i) => ({ id: i, label: t(`impl.${i}` as StringKey) }))}
      />
      <p className="m-0 text-sm text-muted">{t(`impl.${impl}.desc` as StringKey)}</p>
      <ScenarioTabs
        label={t('q.label')}
        value={q}
        onChange={(v) => setQ(v as Question)}
        scenarios={QUESTIONS.map((x) => ({ id: x, label: t(`q.${x}` as StringKey) }))}
      />
      <div
        role="group"
        aria-label={t('diagram.label')}
        className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3"
      >
        {groups.map((g) => {
          const on = hit.has(g.id);
          return (
            <div
              key={g.id}
              className={`rounded-lg border-2 px-3 py-2 ${on ? 'border-accent bg-accent/10' : 'border-border bg-surface'}`}
            >
              <p className="m-0 text-xs font-semibold">{groupTitle(g.id, g.title)}</p>
              <ul className="m-0 mt-1 list-none p-0 font-mono text-xs">
                {g.entries.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <div className="rounded-lg bg-surface-2 px-4 py-3 text-sm" aria-live="polite">
        <p className="m-0 font-semibold">{t('cost.summary', { n: c.examined, total: c.total })}</p>
        <p className="m-0 text-xs text-muted">{t('q.hint')}</p>
      </div>
      <details className="text-xs">
        <summary className="cursor-pointer font-semibold">{t('matrix.title')}</summary>
        <table className="mt-2 border-collapse font-mono">
          <thead>
            <tr>
              <th />
              {OBJECTS.map((o) => (
                <th key={o} scope="col" className="px-2 py-0.5 text-left font-medium text-muted">
                  {o}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DOMAINS.map((d) => (
              <tr key={d}>
                <th scope="row" className="px-2 py-0.5 text-left">
                  {d}
                </th>
                {OBJECTS.map((o) => (
                  <td key={o} className="border border-border/60 px-2 py-0.5">
                    {MATRIX[d][o] ?? ''}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );

  return (
    <Workbench
      stage={stage}
      panels={[
        {
          id: 'tour',
          label: t('panel.tour'),
          content: (
            <div className="flex flex-col gap-2">
              <p className="m-0 text-xs text-muted">{t('tour.intro')}</p>
              {PRESETS.map((p) => {
                const on = impl === p.impl && q === p.q;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    className={`btn justify-start text-left text-sm font-normal ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                    onClick={() => {
                      setImpl(p.impl);
                      setQ(p.q);
                    }}
                  >
                    {tl(p.question)}
                  </button>
                );
              })}
            </div>
          ),
        },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="text-left text-muted">
                    <th className="py-1 pr-2 font-medium">{t('cmp.aspect')}</th>
                    {IMPLS.map((i) => (
                      <th key={i} className="py-1 pr-2 font-medium">
                        {t(`impl.${i}` as StringKey)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COMPARE.map((r) => (
                    <tr key={r.id} className="border-t border-border/60 align-top">
                      <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                        {tl(r.label)}
                      </th>
                      {IMPLS.map((i) => (
                        <td key={i} className="py-1.5 pr-2">
                          {tl(r[i])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ),
        },
      ]}
    />
  );
}
