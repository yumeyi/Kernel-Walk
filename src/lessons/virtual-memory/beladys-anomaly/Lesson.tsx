import { useEffect, useId, useMemo, useState } from 'react';
import { itemCount, useAdjustNote } from '@/components/useAdjustNote';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { NumberInput } from '@/components/NumberInput';
import { Player, type PlayerMarker } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import {
  ALGORITHMS,
  EXPERIMENT,
  LIMITS,
  experiment,
  type Experiment,
  faultCurve,
  findAnomaly,
  formatPages,
  inclusionTrace,
  normalizePages,
  parsePages,
  type Algorithm,
} from './engine';
import { PRESETS } from './presets';
import { Chart, CurveTable, InclusionView } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
const K_IDS = Array.from({ length: LIMITS.maxFrames - 1 }, (_, i) => String(i + 1));

let cachedExperiment: Experiment | undefined;
const getExperiment = () => (cachedExperiment ??= experiment());

export default function BeladysAnomalyLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const pagesId = useId();
  const kId = useId();
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [algo, setAlgo] = useLessonParam<Algorithm>('algo', 'fifo', ALGORITHMS);
  const [presetId, setPresetId] = useState<string>(urlPreset);
  const [pages, setPages] = useState<number[]>(
    () => (PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).pages,
  );
  // k (the smaller frame count of the comparison) is a lesson parameter, so a link shows the same view.
  const [kParam, setKParam] = useLessonParam<string>('k', '3', K_IDS);
  const k = Number(kParam);
  const setK = (v: number) => setKParam(String(Math.max(1, Math.min(LIMITS.maxFrames - 1, v))));
  const [seed, setSeed] = useState(1);
  const [found, setFound] = useState<{ n: number; frames: number[] } | 'none' | null>(null);
  const [panel, setPanel] = useState('code');
  const norm = useMemo(() => normalizePages(pages), [pages]);
  const curves = useMemo(
    () => ({
      fifo: faultCurve('fifo', norm, LIMITS.maxFrames),
      lru: faultCurve('lru', norm, LIMITS.maxFrames),
      opt: faultCurve('opt', norm, LIMITS.maxFrames),
    }),
    [norm],
  );
  const trace = useMemo(() => inclusionTrace(algo, norm, k), [algo, norm, k]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const markers = useMemo(
    () =>
      trace.flatMap((s, index): PlayerMarker[] => {
        if (s.state.bigFault && !s.state.smallFault) {
          return [{ index, tone: 'err', label: t('mark.bigFault') }];
        }
        if (
          s.state.violation.length > 0 &&
          (index === 0 || trace[index - 1]!.state.violation.length === 0)
        ) {
          return [{ index, tone: 'warn', label: t('mark.violation') }];
        }
        return [];
      }),
    [trace, t],
  );
  // The experiment runs thousands of strings (a few hundred ms): compute it only once, when its
  // tab is first opened.
  const exp = useMemo(() => (panel === 'experiment' ? getExperiment() : null), [panel]);

  const formatted = formatPages(norm);
  const [text, setText] = useState(formatted);
  useEffect(() => setText(formatted), [formatted]);
  const adjust = useAdjustNote(formatted);
  const apply = () => {
    const parsed = parsePages(text);
    const next = normalizePages(parsed);
    adjust.check(
      itemCount(text, /[\s,;]+/) !== parsed.length,
      formatPages(parsed),
      formatPages(next),
    );
    if (formatPages(next) === formatted) {
      setText(formatted);
      return;
    }
    setPresetId('');
    setUrlPreset(null);
    setFound(null);
    setPages(next);
  };

  return (
    <Workbench
      onPanelChange={setPanel}
      stage={
        <div className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <ScenarioTabs
              label={t('algo.label')}
              value={algo}
              onChange={(a) => setAlgo(a as Algorithm)}
              scenarios={ALGORITHMS.map((a) => ({ id: a, label: t(`algo.${a}` as StringKey) }))}
            />
            <ScenarioTabs
              label={t('preset.label')}
              value={presetId}
              onChange={(id) => {
                const p = PRESETS.find((x) => x.id === id)!;
                setPresetId(id);
                setUrlPreset(id);
                setFound(null);
                setPages(p.pages);
              }}
              scenarios={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
            />
          </div>
          <Chart curves={curves} t={t} />
          <CurveTable curves={curves} algo={algo} t={t} />
          <InclusionView state={step.state} t={t} />
        </div>
      }
      controls={<Player player={player} markers={markers} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="policy.c" />,
        },
        {
          id: 'inputs',
          label: tg('panel.inputs'),
          content: (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor={pagesId} className="text-xs text-muted">
                  {t('in.pages', { max: LIMITS.maxRefs })}
                </label>
                <div className="flex gap-2">
                  <input
                    id={pagesId}
                    className="input min-w-0 flex-1 font-mono"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onBlur={apply}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing) apply();
                    }}
                  />
                  <button type="button" className="btn" onClick={apply}>
                    {t('in.apply')}
                  </button>
                </div>
                {adjust.note}
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor={kId} className="text-xs text-muted">
                  {t('in.k')}
                </label>
                <NumberInput
                  id={kId}
                  className="input w-16 text-center font-mono"
                  value={k}
                  min={LIMITS.minFrames}
                  max={LIMITS.maxFrames - 1}
                  onChange={setK}
                />
              </div>
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  className="btn justify-start"
                  onClick={() => {
                    const f = findAnomaly(seed);
                    setSeed(seed + 1);
                    setPresetId('');
                    setUrlPreset(null);
                    if (f) {
                      setPages(f.pages);
                      setAlgo('fifo');
                      // Show the first frame count where the anomaly appears: compare k = at − 1 and at.
                      setK(
                        Math.max(LIMITS.minFrames, Math.min(f.at[0]! - 1, LIMITS.maxFrames - 1)),
                      );
                      setFound({ n: f.attempts, frames: f.at });
                    } else setFound('none');
                  }}
                >
                  {t('in.find')}
                </button>
                <p className="m-0 text-xs text-muted" role="status">
                  {found === null
                    ? ''
                    : found === 'none'
                      ? t('in.notFound')
                      : t('in.found', { n: found.n, frames: found.frames })}
                </p>
              </div>
            </div>
          ),
        },
        {
          id: 'experiment',
          label: t('exp.title'),
          content: exp ? (
            <div className="flex flex-col gap-2">
              <p className="m-0 text-sm">
                {t('exp.desc', {
                  strings: exp.strings,
                  length: exp.length,
                  alphabet: exp.alphabet,
                  maxFrames: exp.maxFrames,
                })}
              </p>
              <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 text-sm">
                {ALGORITHMS.map((a) => (
                  <div key={a} className="contents">
                    <dt className="text-muted">{t(`algo.${a}` as StringKey)}</dt>
                    <dd className="m-0 font-semibold">
                      {t('exp.count', { n: exp.anomalous[a], total: EXPERIMENT.strings })}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null,
        },
      ]}
    />
  );
}
