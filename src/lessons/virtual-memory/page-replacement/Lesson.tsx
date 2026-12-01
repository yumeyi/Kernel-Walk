import { useCallback, useId, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { prevState } from '@/components/delta';
import { Metric, MetricGrid } from '@/components/Metric';
import { Player, type PlayerMarker } from '@/components/Player';
import { PredictPanel } from '@/components/PredictPanel';
import { PresetStrip } from '@/components/PresetStrip';
import { usePredict, type PredictQuestion } from '@/components/usePredict';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useCompareParam } from '@/components/useCompareParam';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { codeFor } from './code';
import {
  ALGORITHMS,
  compareAll,
  metrics,
  normalize,
  simulate,
  type Algorithm,
  type PageInput,
} from './engine';
import { InputsPanel } from './InputsPanel';
import { PRESETS } from './presets';
import { FrameDetails, FrameTable } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function PageReplacementLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [urlAlgo, setUrlAlgo] = useLessonParam<'' | Algorithm>('algo', '', ['', ...ALGORITHMS]);
  const [presetLoads, setPresetLoads] = useState(0);
  const [presetId, setPresetId] = useState(urlPreset);
  const [input, setInput] = useState<PageInput>(() => {
    const start = structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input);
    return urlAlgo ? { ...start, algorithm: urlAlgo } : start;
  });
  const [panel, setPanel] = useState('code');

  const norm = useMemo(() => normalize(input), [input]);
  const trace = useMemo(() => simulate(norm), [norm]);
  // Optional second algorithm on the same reference string; step k is reference k in both.
  const vsId = useId();
  const [vs, setVs] = useCompareParam<Algorithm>(ALGORITHMS, norm.algorithm);
  const statesB = useMemo(
    () => (vs ? simulate({ ...norm, algorithm: vs }).map((s) => s.state) : null),
    [norm, vs],
  );
  const states = useMemo(() => trace.map((s) => s.state), [trace]);
  const player = usePlayer(trace.length, trace);
  // "Predict, then see": before each reference, guess hit / free frame / which page is evicted.
  const [predictOn, setPredictOn] = useState(false);
  const questionFor = useCallback(
    (i: number): PredictQuestion | null => {
      const st = trace[i]!.state;
      const before = trace[i - 1]?.state;
      if (!before || st.page === null) return null;
      const resident = before.frames.flatMap((f) => (f && f.page !== st.page ? [f.page] : []));
      const options = [
        { id: 'hit', label: t('predict.hit') },
        ...(before.frames.some((f) => f === null)
          ? [{ id: 'free', label: t('predict.free') }]
          : []),
        ...resident.map((v) => ({ id: `evict-${v}`, label: t('predict.evict', { v }) })),
      ];
      return {
        prompt: t('predict.q', { n: st.index + 1, p: st.page }),
        options,
        answer: !st.fault ? 'hit' : st.evicted ? `evict-${st.evicted.page}` : 'free',
      };
    },
    [trace, t],
  );
  const predict = usePredict(player, predictOn, questionFor, trace);
  // Evictions (dirty ones need a write-back), to jump between on the timeline.
  const markers = useMemo(
    () =>
      trace.flatMap(({ state: st }, index): PlayerMarker[] =>
        st.evicted && st.page !== null
          ? [
              {
                index,
                tone: st.evicted.dirty ? 'err' : 'warn',
                label: t(st.evicted.dirty ? 'mark.evictDirty' : 'mark.evict', {
                  n: st.index + 1,
                  p: st.page,
                  v: st.evicted.page,
                }),
              },
            ]
          : [],
      ),
    [trace, t],
  );
  const step = trace[player.index]!;
  const final = useMemo(() => metrics(trace), [trace]);
  const comparison = useMemo(() => (panel === 'compare' ? compareAll(norm) : []), [panel, norm]);
  const hits = step.state.index + 1 - step.state.faults;

  const edit = (next: PageInput) => {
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
                setPresetLoads((k) => k + 1);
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
          <FrameTable
            states={states}
            refs={norm.refs}
            frames={norm.frames}
            current={player.index}
            t={t}
          />
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label htmlFor={vsId} className="text-muted">
              {t('vs.label')}
            </label>
            <select
              id={vsId}
              className="input w-auto py-0.5"
              value={vs}
              onChange={(e) => setVs((e.target.value as Algorithm) || null)}
            >
              <option value="">{t('vs.none')}</option>
              {ALGORITHMS.filter((a) => a !== norm.algorithm).map((a) => (
                <option key={a} value={a}>
                  {t(`algo.${a}` as StringKey)}
                </option>
              ))}
            </select>
          </div>
          {vs && statesB && (
            <section
              aria-label={t('vs.label')}
              className="rounded-lg border border-dashed border-border p-2"
            >
              <p className="label m-0 mb-1">
                {t('vs.title', {
                  alg: t(`algo.${vs}` as StringKey),
                  n: statesB[Math.min(player.index, statesB.length - 1)]!.faults,
                })}
              </p>
              <FrameTable
                states={statesB}
                refs={norm.refs}
                frames={norm.frames}
                current={Math.min(player.index, statesB.length - 1)}
                t={t}
              />
            </section>
          )}
          <MetricGrid>
            <Metric label={t('m.faults')} value={step.state.faults} />
            <Metric label={t('m.hits')} value={hits} />
          </MetricGrid>
          <FrameDetails
            state={step.state}
            prev={prevState(trace, player.index)}
            algorithm={norm.algorithm}
            t={t}
          />
        </div>
      }
      controls={<Player player={predict.controls} markers={markers} />}
      notice={<PredictPanel predict={predict} enabled={predictOn} onToggle={setPredictOn} />}
      narration={
        // aging: the timer tick happens in the same step, before the reference
        step.state.ticked
          ? `${t('tick.note')}${locale === 'zh-TW' ? '' : ' '}${t(step.narration.key, step.narration.params)}`
          : t(step.narration.key, step.narration.params)
      }
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: (
            <CodePanel code={codeFor(norm.algorithm)} active={step.marks} title="replace.c" />
          ),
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
                        setPresetLoads((k) => k + 1);
                      }}
                    >
                      {tl(p.label)}
                    </button>
                  );
                })}
              </div>
              {/* a fresh panel per preset load: no draft text or ignored-token notice carries over */}
              <InputsPanel key={presetLoads} input={norm} onChange={edit} t={t} />
            </div>
          ),
        },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <div className="flex flex-col gap-3">
              <MetricGrid>
                <Metric label={t('m.faults')} value={final.faults} />
                <Metric label={t('m.ratio')} value={`${(final.hitRatio * 100).toFixed(0)}%`} />
                <Metric label={t('m.writebacks')} value={final.writebacks} />
              </MetricGrid>
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="py-1 pr-2 font-medium">{t('cmp.algorithm')}</th>
                    <th className="py-1 pr-2 text-right font-medium">{t('cmp.faults')}</th>
                    <th className="py-1 pr-2 text-right font-medium">{t('cmp.ratio')}</th>
                    <th className="py-1 text-right font-medium">{t('cmp.wb')}</th>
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
                      <td className="py-1 pr-2 text-right tabular-nums">{c.metrics.faults}</td>
                      <td className="py-1 pr-2 text-right tabular-nums">
                        {(c.metrics.hitRatio * 100).toFixed(0)}%
                      </td>
                      <td className="py-1 text-right tabular-nums">{c.metrics.writebacks}</td>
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
