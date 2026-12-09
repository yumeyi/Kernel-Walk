import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { InlineCode } from '@/components/InlineCode';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor } from '@/components/scrollLayout';
import { useLessonParam } from '@/components/useLessonParam';
import { useSelectionParam } from '@/components/useSelectionParam';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { BurstsDiagram, StateDiagram, TimelineDiagram } from './Diagram';
import {
  BURSTS,
  DECISIONS,
  DECISION_INFO,
  METRIC_INFO,
  METRICS,
  decisionMarks,
  schedulesAt,
  TIMELINE,
  timelineMetrics,
  VIEWS,
  type BurstId,
  type DecisionId,
  type MetricId,
  type View,
} from './model';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const TERMS = ['util', 'thr', 'tat', 'wait', 'resp'] as const;

export default function SchedulingBasicsLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [view, setView] = useLessonParam<View>('view', 'bursts', VIEWS);
  // Every choice is in the URL, so a reload or a shared link opens the same view (M-U08-01).
  // Each view has its own key: the three selections are different sets of ids.
  const [burst, setBurst] = useSelectionParam(Object.keys(BURSTS) as BurstId[], 'io-bound');
  const [dec, setDec] = useLessonParam<'' | DecisionId>('dec', 'timeout', ['', ...DECISIONS]);
  const decision = dec === '' ? null : dec;
  const setDecision = (next: DecisionId | null) => setDec(next ?? '');
  const [metric, setMetric] = useLessonParam<MetricId>('metric', 'response', METRICS);
  const [pre, setPre] = useLessonParam<'p' | 'n'>('pre', 'p', ['p', 'n']);
  const preemptive = pre === 'p';
  const setPreemptive = (on: boolean) => setPre(on ? 'p' : 'n');

  const tm = timelineMetrics(TIMELINE.arrival, TIMELINE.segments);
  const selectedPreset = PRESETS.find((p) => {
    if (p.view !== view) return false;
    if (view === 'bursts') return p.select === burst;
    if (view === 'decisions') return p.select === decision && p.preemptive === preemptive;
    return p.select === metric;
  });

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('view.label')}
        value={view}
        onChange={(v) => setView(v as View)}
        scenarios={VIEWS.map((v) => ({ id: v, label: t(`view.${v}` as StringKey) }))}
      />
      {view === 'bursts' && (
        <>
          <ScrollArea label={t('bursts.diagram')} minWidth={minWidthFor(640, 10.5)}>
            <BurstsDiagram
              selected={burst}
              onSelect={(id) => setBurst((b) => (b === id ? null : id))}
              t={t}
              tl={tl}
            />
          </ScrollArea>
          <div
            className="min-h-[7rem] rounded-lg bg-surface-2 px-4 py-3 text-sm leading-6"
            aria-live="polite"
          >
            {burst ? (
              <dl className="m-0 grid gap-1.5">
                <Row label={tl(BURSTS[burst].name)} text={tl(BURSTS[burst].detail)} />
                <Row label={t('bursts.scheduling')} text={tl(BURSTS[burst].scheduling)} />
              </dl>
            ) : (
              <p className="m-0 text-muted">{t('bursts.hint')}</p>
            )}
          </div>
        </>
      )}
      {view === 'decisions' && (
        <>
          <ScenarioTabs
            label={t('dec.mode')}
            value={preemptive ? 'p' : 'n'}
            onChange={(v) => setPreemptive(v === 'p')}
            scenarios={[
              { id: 'n', label: t('dec.nonpreemptive') },
              { id: 'p', label: t('dec.preemptive') },
            ]}
          />
          <ScrollArea label={t('state.diagram')} minWidth={minWidthFor(640, 10.5)}>
            <StateDiagram
              selected={decision}
              preemptive={preemptive}
              onSelect={(id) => setDecision(decision === id ? null : id)}
              t={t}
              tl={tl}
            />
          </ScrollArea>
          <div
            className="min-h-[7rem] rounded-lg bg-surface-2 px-4 py-3 text-sm leading-6"
            aria-live="polite"
          >
            {decision ? (
              <>
                <p className="m-0 flex flex-wrap items-center gap-2">
                  <strong className="text-base">
                    {t('state.transition', {
                      n: DECISION_INFO[decision].n,
                      name: tl(DECISION_INFO[decision].name),
                    })}
                  </strong>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                      schedulesAt(decision, preemptive)
                        ? 'border-accent/50 text-accent'
                        : 'border-border text-muted'
                    }`}
                  >
                    {schedulesAt(decision, preemptive) ? t('dec.schedules') : t('dec.skips')}
                  </span>
                </p>
                <p className="m-0 mt-1 text-xs text-muted">
                  {DECISION_INFO[decision].forced ? t('dec.forced') : t('dec.optional')}
                </p>
                <p className="m-0 mt-1.5">
                  <InlineCode text={tl(DECISION_INFO[decision].detail)} />
                </p>
              </>
            ) : (
              <p className="m-0 text-muted">{t('dec.hint')}</p>
            )}
          </div>
        </>
      )}
      {view === 'metrics' && (
        <>
          <ScrollArea label={t('tl.diagram')} minWidth={minWidthFor(640, 10)}>
            <TimelineDiagram
              segments={TIMELINE.segments}
              arrival={TIMELINE.arrival}
              spans={METRIC_INFO[metric].spans(tm, TIMELINE.segments)}
              t={t}
            />
          </ScrollArea>
          <div role="group" aria-label={t('tl.metrics')} className="flex flex-wrap gap-1.5">
            {METRICS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={metric === m}
                className={`btn text-sm ${metric === m ? 'border-accent bg-accent/10 text-accent' : ''}`}
                onClick={() => setMetric(m)}
              >
                {tl(METRIC_INFO[m].name)}
              </button>
            ))}
          </div>
          <div
            className="min-h-[7rem] rounded-lg bg-surface-2 px-4 py-3 text-sm leading-6"
            aria-live="polite"
          >
            <p className="m-0 text-sm font-semibold">{tl(METRIC_INFO[metric].formula)}</p>
            <p className="m-0 mt-1.5">{tl(METRIC_INFO[metric].detail)}</p>
          </div>
        </>
      )}
    </div>
  );

  const markNames: string[] =
    view === 'bursts' && burst
      ? [burst]
      : view === 'decisions' && decision
        ? decisionMarks(decision, preemptive)
        : view === 'metrics' && metric === 'dispatch'
          ? ['dispatch']
          : [];

  const tour = (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-xs text-muted">{t('tour.intro')}</p>
      {PRESETS.map((p) => (
        <button
          key={p.id}
          type="button"
          aria-pressed={selectedPreset?.id === p.id}
          className={`btn justify-start text-left text-sm font-normal ${
            selectedPreset?.id === p.id ? 'border-accent bg-accent/10 text-accent' : ''
          }`}
          onClick={() => {
            setView(p.view);
            if (p.view === 'bursts') setBurst(p.select as BurstId);
            if (p.view === 'decisions') {
              setDecision(p.select as DecisionId);
              if (p.preemptive !== undefined) setPreemptive(p.preemptive);
            }
            if (p.view === 'metrics') setMetric(p.select as MetricId);
          }}
        >
          {tl(p.question)}
        </button>
      ))}
    </div>
  );

  const terms = (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="text-left text-xs text-muted">
            <th className="py-1 pr-2 font-medium">{t('terms.criterion')}</th>
            <th className="py-1 font-medium">{t('terms.goal')}</th>
          </tr>
        </thead>
        <tbody>
          {TERMS.map((k) => (
            <tr key={k} className="border-t border-border/60">
              <th scope="row" className="py-1.5 pr-2 text-left text-xs font-semibold">
                {t(`terms.${k}` as StringKey)}
              </th>
              <td className="py-1.5 text-xs">{t(`terms.${k}.g` as StringKey)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <Workbench
      stage={stage}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={markNames} title="sched.c" />,
        },
        { id: 'tour', label: t('panel.tour'), content: tour },
        { id: 'terms', label: t('panel.terms'), content: terms },
      ]}
    />
  );
}

function Row({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-muted">{label}</dt>
      <dd className="m-0">{text}</dd>
    </div>
  );
}
