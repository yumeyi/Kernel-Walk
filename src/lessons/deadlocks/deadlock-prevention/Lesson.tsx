import { useMemo } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { LockGraph } from './Diagram';
import {
  CASES,
  CONDITIONS,
  CONDITION_IDS,
  VIEWS,
  applyOrder,
  findCycle,
  lockGraph,
  violations,
  type ConditionId,
  type View,
} from './model';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const COND_PARAMS: readonly (ConditionId | 'none')[] = [...CONDITION_IDS, 'none'];
const CASE_IDS = CASES.map((c) => c.id);
const ON_OFF = ['on', 'off'] as const;

export default function DeadlockPreventionLesson() {
  const { t: tg, tl, withColon } = useI18n();
  const t = useLessonStrings(strings);
  const [view, setView] = useLessonParam<View>('view', 'conditions', VIEWS);
  // Selections live in the URL (D1), so a guided question or a shared link opens the same view.
  const [condParam, setCondParam] = useLessonParam<ConditionId | 'none'>(
    'cond',
    'circular',
    COND_PARAMS,
  );
  const cond = condParam === 'none' ? null : condParam;
  const setCond = (c: ConditionId | null) => setCondParam(c ?? 'none');
  const [caseId, setCaseId] = useLessonParam('case', CASES[0]!.id, CASE_IDS);
  const [orderedParam, setOrderedParam] = useLessonParam<'on' | 'off'>('ordered', 'off', ON_OFF);
  const ordered = orderedParam === 'on';
  const setOrdered = (on: boolean) => setOrderedParam(on ? 'on' : 'off');

  const kase = CASES.find((c) => c.id === caseId) ?? CASES[0]!;
  const analysis = useMemo(() => {
    const threads = ordered ? applyOrder(kase.threads) : kase.threads;
    const edges = lockGraph(threads);
    return { threads, edges, cycle: findCycle(edges), against: violations(edges).length };
  }, [kase, ordered]);

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('view.label')}
        value={view}
        onChange={(v) => setView(v as View)}
        scenarios={VIEWS.map((v) => ({ id: v, label: t(`view.${v}` as StringKey) }))}
      />

      {view === 'conditions' && (
        <>
          <div role="group" aria-label={t('cond.title')} className="grid gap-2 sm:grid-cols-2">
            {CONDITION_IDS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={cond === id}
                className={`btn justify-between text-left ${cond === id ? 'border-accent bg-accent/10 text-accent' : ''}`}
                onClick={() => setCond(cond === id ? null : id)}
              >
                <span>{tl(CONDITIONS[id].name)}</span>
                {CONDITIONS[id].practical && (
                  <span className="text-xs font-semibold text-ok">{t('cond.practical')}</span>
                )}
              </button>
            ))}
          </div>
          <div
            className="min-h-[9rem] rounded-lg bg-surface-2 px-4 py-3 text-sm leading-6"
            aria-live="polite"
          >
            {cond ? (
              <dl className="m-0 grid gap-1.5">
                {(['technique', 'cost', 'used'] as const).map((k) => (
                  <div key={k}>
                    <dt className="text-xs font-semibold text-muted">
                      {t(`cond.${k}` as StringKey)}
                    </dt>
                    <dd className="m-0">{tl(CONDITIONS[cond][k])}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="m-0 text-muted">{t('cond.hint')}</p>
            )}
          </div>
        </>
      )}

      {view === 'order' && (
        <>
          <div role="group" aria-label={t('order.case')} className="grid gap-2 sm:grid-cols-2">
            {CASES.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={caseId === c.id}
                className={`btn justify-start text-left ${caseId === c.id ? 'border-accent bg-accent/10 text-accent' : ''}`}
                onClick={() => setCaseId(c.id)}
              >
                {tl(c.title)}
              </button>
            ))}
          </div>
          <p className="m-0 text-sm">
            {ordered ? t('order.original', { note: tl(kase.note) }) : tl(kase.note)}
          </p>
          {ordered && <p className="m-0 text-sm">{t('order.appliedNote')}</p>}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={ordered}
              onChange={(e) => setOrdered(e.target.checked)}
            />
            {t('order.apply')}
          </label>
          <LockGraph edges={analysis.edges} cycle={analysis.cycle} t={t} />
          <ul
            className="m-0 flex list-none flex-wrap gap-x-5 gap-y-1 p-0 font-mono text-xs"
            aria-label={t('order.threads')}
          >
            {analysis.threads.map((th, i) => (
              <li key={i}>
                <span className="font-sans">{withColon(`T${i + 1}`)}</span>
                {th.join(' → ')}
              </li>
            ))}
          </ul>
          <div aria-live="polite" className="flex flex-col gap-1">
            {analysis.cycle ? (
              <p className="m-0 rounded-lg border border-err/50 bg-err/10 px-3 py-2 text-sm font-semibold text-err">
                {t('order.cycle', { path: [...analysis.cycle, analysis.cycle[0]!].join(' → ') })}
              </p>
            ) : (
              <p className="m-0 rounded-lg border border-ok/50 bg-ok/10 px-3 py-2 text-sm font-semibold text-ok">
                {t('order.nocycle')}
              </p>
            )}
            <p className="m-0 text-xs text-muted">
              {t('order.against', { n: analysis.against })} · {t('order.note')}
            </p>
          </div>
        </>
      )}
    </div>
  );

  const tour = (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-xs text-muted">{t('tour.intro')}</p>
      {PRESETS.map((p) => (
        <button
          key={p.id}
          type="button"
          className="btn justify-start text-left text-sm font-normal"
          onClick={() => {
            setView(p.view);
            if (p.view === 'conditions') setCond(p.select as ConditionId);
            else {
              setCaseId(p.select);
              setOrdered(p.ordered === true);
            }
          }}
        >
          {tl(p.question)}
        </button>
      ))}
    </div>
  );

  const marks = view === 'conditions' && cond ? [cond] : view === 'order' ? ['circular'] : [];

  return (
    <Workbench
      stage={stage}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={marks} title="prevention.c" />,
        },
        { id: 'tour', label: t('panel.tour'), content: tour },
      ]}
    />
  );
}
