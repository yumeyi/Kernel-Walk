import { useCallback, useId, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Metric, MetricGrid } from '@/components/Metric';
import { Player, type PlayerMarker } from '@/components/Player';
import { PredictPanel } from '@/components/PredictPanel';
import { PresetStrip } from '@/components/PresetStrip';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useCompareParam } from '@/components/useCompareParam';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { usePredict, type PredictQuestion } from '@/components/usePredict';
import { Workbench } from '@/components/Workbench';
import { codeFor } from './code';
import {
  ALGORITHMS,
  compareAll,
  metrics,
  normalize,
  simulate,
  type Algorithm,
  type DiskInput,
} from './engine';
import { InputsPanel } from './InputsPanel';
import { PRESETS } from './presets';
import { DiskChart, QueueView } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function DiskSchedulingLesson() {
  const { t: tg, tl, withColon } = useI18n();
  const t = useLessonStrings(strings);
  const unit = (n: number) => t(n === 1 ? 'm.unitOne' : 'm.unit');
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [urlAlgo, setUrlAlgo] = useLessonParam<'' | Algorithm>('algo', '', ['', ...ALGORITHMS]);
  const [presetId, setPresetId] = useState(urlPreset);
  const [input, setInput] = useState<DiskInput>(() => {
    const start = structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input);
    return urlAlgo ? { ...start, algorithm: urlAlgo } : start;
  });
  const [panel, setPanel] = useState('code');
  const vsId = useId();

  const norm = useMemo(() => normalize(input), [input]);
  const [vs, setVs] = useCompareParam<Algorithm>(ALGORITHMS, norm.algorithm);
  const trace = useMemo(() => simulate(norm), [norm]);
  const vsTrace = useMemo(() => (vs ? simulate({ ...norm, algorithm: vs }) : null), [norm, vs]);
  const result = useMemo(() => metrics(trace), [trace]);
  const comparison = useMemo(() => (panel === 'compare' ? compareAll(norm) : []), [panel, norm]);
  const player = usePlayer(Math.max(trace.length, vsTrace?.length ?? 0), trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;
  const vsStep = vsTrace ? vsTrace[Math.min(player.index, vsTrace.length - 1)]! : null;
  const [predictOn, setPredictOn] = useState(false);
  const questionFor = useCallback(
    (i: number): PredictQuestion | null => {
      if (i >= trace.length) return null;
      const st = trace[i]!.state;
      const before = trace[i - 1]?.state;
      if (!before || before.pending.length < 2 || st.served.length === before.served.length)
        return null;
      const picked = st.served[st.served.length - 1]!;
      const unique = [...new Set(before.pending)].sort((a, b) => a - b);
      if (unique.length < 2) return null;
      return {
        prompt: t('predict.q', { head: before.head }),
        options: unique.map((c) => ({ id: String(c), label: String(c) })),
        answer: String(picked),
      };
    },
    [trace, t],
  );
  const predict = usePredict(player, predictOn, questionFor, trace);
  const markers = useMemo(
    () =>
      trace.flatMap((s, index): PlayerMarker[] => {
        if (
          s.narration.key === 'step.edge' ||
          s.narration.key === 'step.jump' ||
          s.narration.key === 'step.jumpServe'
        ) {
          return [{ index, tone: 'warn', label: t(s.narration.key, s.narration.params) }];
        }
        // C-SCAN/C-LOOK: the return jump runs backwards, but the sweep after it keeps the old
        // direction; compare with the step before the jump (Fix16 S-U17-07)
        const afterJump = ['step.jump', 'step.jumpServe'].includes(
          trace[index - 1]?.narration.key ?? '',
        );
        const prev = trace[index - (afterJump ? 2 : 1)]?.state;
        if (prev?.heading && s.state.heading && prev.heading !== s.state.heading) {
          return [{ index, tone: 'accent', label: `${prev.head} → ${s.state.head}` }];
        }
        return [];
      }),
    [trace, t],
  );

  const edit = (next: DiskInput) => {
    setPresetId('');
    setUrlPreset(null);
    setInput(next);
  };

  return (
    <Workbench
      onPanelChange={setPanel}
      stage={
        <div className="flex flex-col gap-3">
          <PresetStrip
            label={tg('panel.presets')}
            items={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
            active={presetId}
            onSelect={(id) => {
              const p = PRESETS.find((x) => x.id === id);
              if (p) {
                setPresetId(p.id);
                setUrlPreset(p.id);
                setUrlAlgo(null);
                setInput(structuredClone(p.input));
              }
            }}
          />
          <ScenarioTabs
            label={t('algo.label')}
            value={norm.algorithm}
            onChange={(a) => {
              // Switching algorithm keeps the preset's data and is shared in the URL.
              setUrlAlgo(a as Algorithm);
              setInput({ ...input, algorithm: a as Algorithm });
            }}
            scenarios={ALGORITHMS.map((a) => ({ id: a, label: t(`algo.${a}` as StringKey) }))}
          />
          <div>
            <DiskChart
              state={step.state}
              cylinders={norm.cylinders}
              requests={norm.requests}
              t={t}
            />
          </div>
          <QueueView state={step.state} t={t} />
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label htmlFor={vsId} className="text-muted">
              {tg('vs.label')}
            </label>
            <select
              id={vsId}
              className="input w-auto py-0.5"
              value={vs}
              onChange={(e) => setVs((e.target.value as Algorithm) || null)}
            >
              <option value="">{tg('vs.none')}</option>
              {ALGORITHMS.filter((a) => a !== norm.algorithm).map((a) => (
                <option key={a} value={a}>
                  {t(`algo.${a}` as StringKey)}
                </option>
              ))}
            </select>
          </div>
          {vs && vsStep && (
            <section
              aria-label={tg('vs.label')}
              className="rounded-lg border border-dashed border-border p-2"
            >
              <p className="label m-0 mb-1">
                {t(`algo.${vs}` as StringKey)} · {withColon(t('m.total'))}
                {vsStep.state.total} {unit(vsStep.state.total)}
              </p>
              <div>
                <DiskChart
                  state={vsStep.state}
                  cylinders={norm.cylinders}
                  requests={norm.requests}
                  t={t}
                />
              </div>
            </section>
          )}
        </div>
      }
      controls={<Player player={predict.controls} markers={markers} />}
      notice={<PredictPanel predict={predict} enabled={predictOn} onToggle={setPredictOn} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={codeFor(norm.algorithm)} active={step.marks} title="disk.c" />,
        },
        {
          id: 'inputs',
          label: tg('panel.inputs'),
          content: (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                {PRESETS.map((p) => {
                  const on = presetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={on}
                      className={`btn justify-start text-left ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                      onClick={() => {
                        setPresetId(p.id);
                        setUrlPreset(p.id);
                        setUrlAlgo(null);
                        setInput(structuredClone(p.input));
                      }}
                    >
                      {tl(p.label)}
                    </button>
                  );
                })}
              </div>
              <InputsPanel input={norm} onChange={edit} t={t} />
            </div>
          ),
        },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <div className="flex flex-col gap-3">
              <MetricGrid>
                <Metric label={t('m.total')} value={result.total} hint={unit(result.total)} />
                <Metric label={t('m.avg')} value={result.average.toFixed(1)} hint={t('m.unit')} />
                {result.sweep !== result.total && (
                  <Metric label={t('m.sweep')} value={result.sweep} hint={unit(result.sweep)} />
                )}
              </MetricGrid>
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="py-1 pr-2 font-medium">{t('cmp.algorithm')}</th>
                    <th className="py-1 pr-2 text-right font-medium">{t('cmp.total')}</th>
                    <th className="py-1 text-right font-medium">{t('cmp.avg')}</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.map((c) => (
                    <tr
                      key={c.algorithm}
                      className={`border-t border-border/60 ${c.algorithm === norm.algorithm ? 'bg-accent/10 font-semibold' : ''}`}
                    >
                      <th scope="row" className="py-1 pr-2 text-left font-medium">
                        {t(`algo.${c.algorithm}` as StringKey)}
                      </th>
                      <td className="py-1 pr-2 text-right tabular-nums">{c.metrics.total}</td>
                      <td className="py-1 text-right tabular-nums">
                        {c.metrics.average.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="m-0 text-xs text-muted">{t('cmp.note')}</p>
            </div>
          ),
        },
      ]}
    />
  );
}
