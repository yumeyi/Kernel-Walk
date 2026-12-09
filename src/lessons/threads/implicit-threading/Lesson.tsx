import { useId, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberInput } from '@/components/NumberInput';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { codeFor, codeTitle } from './code';
import {
  buildTasks,
  compare,
  LIMITS,
  metrics,
  MODES,
  N_RANGE,
  normalize,
  simulate,
  type Input,
  type Mode,
} from './engine';
import { PRESETS } from './presets';
import { LaneTimeline, QueueView, WorkerCards } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

function Field({ label, children }: { label: string; children: (id: string) => React.ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs text-muted">
        {label}
      </label>
      {children(id)}
    </div>
  );
}

export default function ImplicitThreadingLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [urlMode, setUrlMode] = useLessonParam<'' | Mode>('mode', '', ['', ...MODES]);
  const [activePreset, setActivePreset] = useState(urlPreset);
  const [raw, setRaw] = useState<Input>(() => {
    const start = (PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input;
    return urlMode ? { ...start, mode: urlMode } : start;
  });
  const [epoch, setEpoch] = useState(0);
  const [panel, setPanel] = useState('code');
  const input = useMemo(() => normalize(raw), [raw]);
  const tasks = useMemo(() => buildTasks(input), [input]);
  const trace = useMemo(() => simulate(input), [input]);
  const player = usePlayer(trace.length, `${epoch}:${trace.length}`);
  const step = trace[player.index]!;
  const m = metrics(step.state, input);
  const rows = useMemo(() => (panel === 'compare' ? compare(input) : []), [panel, input]);
  const { mode } = input;
  const requests = mode === 'pool' || mode === 'perRequest';

  const edit = (patch: Partial<Input>, custom = true) => {
    if (custom) {
      setActivePreset('');
      setUrlPreset(null);
    }
    setRaw({ ...input, ...patch });
    setEpoch((e) => e + 1);
  };
  const num = (v: number) => (v > 0 ? v.toFixed(1) : '0');

  // a worker freed in this tick takes a task that was counted as waiting (engine: claimed)
  const next = step.narration.params?.next;
  const tNext = step.narration.params?.tNext;
  return (
    <Workbench
      onPanelChange={setPanel}
      stage={
        <div className="flex flex-col gap-3">
          <ScenarioTabs
            label={t('mode.label')}
            value={mode}
            onChange={(x) => {
              const nextMode = x as Mode;
              // Keep the preset the data came from (and its URL): it lights again under its own
              // mode, and a reload shows the same data under this one.
              setUrlMode(nextMode);
              // From the raw data, not `input`: a mode with a smaller range shows n clamped, but
              // switching back must find the preset's data unchanged (M-U05-05).
              setRaw((r) => ({ ...r, mode: nextMode }));
              setEpoch((e) => e + 1);
            }}
            scenarios={MODES.map((x) => ({ id: x, label: t(`mode.${x}` as StringKey) }))}
          />
          <p className="m-0 text-sm text-muted">{t(`mode.${mode}.desc` as StringKey)}</p>
          <WorkerCards
            state={step.state}
            tasks={tasks}
            perRequest={input.mode === 'perRequest'}
            t={t}
          />
          {/* a thread per request has no queue (the mode's description says so) */}
          {mode !== 'perRequest' && <QueueView state={step.state} tasks={tasks} t={t} />}
          <MetricGrid>
            <Metric label={t('m.time')} value={t('m.ticks', { n: m.time })} />
            {/* S-threads-03: say what the percentage divides by */}
            <Metric
              label={t('m.util')}
              value={`${m.utilPct}%`}
              hint={t(mode === 'perRequest' ? 'm.utilHintPerRequest' : 'm.utilHint', {
                n: m.threads,
              })}
            />
            {requests && (
              <Metric label={t('m.wait')} value={num(m.avgWait)} hint={t('m.soFarStarted')} />
            )}
            {requests && (
              <Metric label={t('m.response')} value={num(m.avgResponse)} hint={t('m.soFarDone')} />
            )}
            {mode !== 'perRequest' && <Metric label={t('m.queue')} value={m.maxQueue} />}
            {mode === 'perRequest' && (
              <Metric label={t('m.threads')} value={m.created} hint={t('m.soFarStarted')} />
            )}
            {mode === 'perRequest' && <Metric label={t('m.overhead')} value={m.overhead} />}
            {!requests && (
              <Metric
                label={t('m.speedup')}
                value={step.state.finished ? `${m.speedup.toFixed(2)}×` : '—'}
              />
            )}
          </MetricGrid>
          <LaneTimeline state={step.state} tasks={tasks} t={t} />
        </div>
      }
      controls={<Player player={player} />}
      narration={
        t(step.narration.key, step.narration.params) +
        (step.narration.params?.done
          ? `${locale === 'zh-TW' ? '' : ' '}${t('tick.alsoDone', { ids: step.narration.params.done })}`
          : '') +
        (Array.isArray(next) && typeof tNext === 'number'
          ? `${locale === 'zh-TW' ? '' : ' '}${t(
              next.length > 1 ? 'tick.alsoNextMany' : 'tick.alsoNext',
              { ids: next, t: tNext },
            )}`
          : '')
      }
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={codeFor(input)} active={step.marks} title={codeTitle(input)} />,
        },
        {
          id: 'inputs',
          label: tg('panel.inputs'),
          content: (
            <div className="flex flex-col gap-3">
              <div>
                <p className="label mb-1.5">{t('in.presets')}</p>
                <div className="flex flex-col gap-1.5">
                  {PRESETS.map((p) => {
                    // a preset is only “on” in the mode it was written for (?mode= can override it)
                    const on = activePreset === p.id && p.input.mode === mode;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={on}
                        className={`btn justify-start text-left text-xs ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                        onClick={() => {
                          setActivePreset(p.id);
                          setUrlPreset(p.id);
                          setUrlMode(null);
                          setRaw(p.input);
                          setEpoch((e) => e + 1);
                        }}
                      >
                        {tl(p.label)}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <Field label={t(`in.n.${mode}` as StringKey)}>
                  {(id) => (
                    <NumberInput
                      id={id}
                      className="input w-20 font-mono"
                      value={input.n}
                      min={N_RANGE[mode][0]}
                      max={N_RANGE[mode][1]}
                      onChange={(n) => edit({ n })}
                    />
                  )}
                </Field>
                {mode !== 'perRequest' && (
                  <Field label={t(`workers.${mode}` as StringKey)}>
                    {(id) => (
                      <NumberInput
                        id={id}
                        className="input w-20 font-mono"
                        value={input.workers}
                        min={LIMITS.workers[0]}
                        max={LIMITS.workers[1]}
                        onChange={(workers) => edit({ workers })}
                      />
                    )}
                  </Field>
                )}
                {requests && (
                  <Field label={t('in.gap')}>
                    {(id) => (
                      <NumberInput
                        id={id}
                        className="input w-20 font-mono"
                        value={input.gap}
                        min={LIMITS.gap[0]}
                        max={LIMITS.gap[1]}
                        onChange={(gap) => edit({ gap })}
                      />
                    )}
                  </Field>
                )}
                {(requests || (mode === 'parallelFor' && input.pattern === 'uniform')) && (
                  <Field label={requests ? t('in.cost') : t('in.cost.loop')}>
                    {(id) => (
                      <NumberInput
                        id={id}
                        className="input w-20 font-mono"
                        value={input.cost}
                        min={LIMITS.cost[0]}
                        max={LIMITS.cost[1]}
                        onChange={(cost) => edit({ cost })}
                      />
                    )}
                  </Field>
                )}
                {mode === 'perRequest' && (
                  <Field label={t('in.create')}>
                    {(id) => (
                      <NumberInput
                        id={id}
                        className="input w-20 font-mono"
                        value={input.create}
                        min={LIMITS.create[0]}
                        max={LIMITS.create[1]}
                        onChange={(create) => edit({ create })}
                      />
                    )}
                  </Field>
                )}
                {mode === 'parallelFor' && input.schedule === 'dynamic' && (
                  <Field label={t('in.chunk')}>
                    {(id) => (
                      <NumberInput
                        id={id}
                        className="input w-20 font-mono"
                        value={input.chunk}
                        min={LIMITS.chunk[0]}
                        max={LIMITS.chunk[1]}
                        onChange={(chunk) => edit({ chunk })}
                      />
                    )}
                  </Field>
                )}
                {mode === 'forkJoin' && (
                  <Field label={t('in.threshold')}>
                    {(id) => (
                      <NumberInput
                        id={id}
                        className="input w-20 font-mono"
                        value={input.threshold}
                        min={1}
                        max={input.n}
                        onChange={(threshold) => edit({ threshold })}
                      />
                    )}
                  </Field>
                )}
              </div>
              {mode === 'parallelFor' && (
                <>
                  <ScenarioTabs
                    label={t('in.schedule')}
                    value={input.schedule}
                    onChange={(schedule) => edit({ schedule: schedule as Input['schedule'] })}
                    scenarios={(['static', 'dynamic'] as const).map((x) => ({
                      id: x,
                      label: t(`in.schedule.${x}` as StringKey),
                    }))}
                  />
                  <ScenarioTabs
                    label={t('in.pattern')}
                    value={input.pattern}
                    onChange={(pattern) => edit({ pattern: pattern as Input['pattern'] })}
                    scenarios={(['uniform', 'increasing', 'random'] as const).map((x) => ({
                      id: x,
                      label: t(`in.pattern.${x}` as StringKey),
                    }))}
                  />
                </>
              )}
            </div>
          ),
        },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <div className="flex flex-col gap-2">
              <p className="label m-0">{t('cmp.title')}</p>
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="py-1 pr-2 font-medium">{t('cmp.setting')}</th>
                    <th className="py-1 pr-2 text-right font-medium">{t('cmp.time')}</th>
                    <th className="py-1 pr-2 text-right font-medium">{t('cmp.util')}</th>
                    {requests && <th className="py-1 text-right font-medium">{t('cmp.extra')}</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr
                      key={r.key + JSON.stringify(r.params)}
                      className="border-t border-border/60"
                    >
                      <th scope="row" className="py-1 pr-2 text-left font-medium">
                        {t(r.key, r.params)}
                      </th>
                      <td className="py-1 pr-2 text-right tabular-nums">
                        {r.m.time}
                        {r.truncated ? ` ${t('cmp.truncated')}` : ''}
                      </td>
                      <td className="py-1 pr-2 text-right tabular-nums">{r.m.utilPct}%</td>
                      {requests && (
                        <td className="py-1 text-right tabular-nums">{num(r.m.avgResponse)}</td>
                      )}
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
