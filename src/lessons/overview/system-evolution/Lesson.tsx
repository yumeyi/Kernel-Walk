import { useMemo } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberSlider } from '@/components/NumberSlider';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePresetSetting } from '@/components/usePresetSetting';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { LIMITS, MODES, normalize, run, simulate, summary, type Input, type Mode } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

const Q_VALUES = Array.from({ length: LIMITS.maxQuantum }, (_, i) => String(i + 1));

export default function SystemEvolutionLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [mode, setMode] = useLessonParam<Mode>('mode', 'batch', MODES);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const preset = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  // A preset implies its time slice; one chosen by hand is a URL parameter (?q=).
  const [quantumSetting, setQuantumSetting] = usePresetSetting(
    'q',
    Q_VALUES,
    String(preset.quantum),
  );
  const quantum = Number(quantumSetting);
  const setQuantum = (v: number) =>
    setQuantumSetting(String(Math.min(LIMITS.maxQuantum, Math.max(1, Math.round(v) || 1))), false);
  const input: Input = useMemo(
    () => normalize({ mode, jobs: preset.jobs, quantum }),
    [mode, preset, quantum],
  );
  const trace = useMemo(() => simulate(input), [input]);
  const total = useMemo(() => run(input).length - 1, [input]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;
  const sums = useMemo(() => MODES.map((m) => ({ m, s: summary({ ...input, mode: m }) })), [input]);
  const cur = sums.find((x) => x.m === mode)!.s;
  const f = (n: number) => n.toFixed(1);

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('mode.label')}
        value={mode}
        onChange={(m) => setMode(m as Mode)}
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
      />
      <Stage state={step.state} input={input} total={total} t={t} />
      <MetricGrid>
        <Metric label={t('stat.util')} value={`${Math.round(cur.utilization * 100)}%`} />
        <Metric label={t('stat.makespan')} value={cur.makespan} />
        <Metric label={t('stat.turnaround')} value={f(cur.avgTurnaround)} />
        <Metric label={t('stat.response')} value={f(cur.avgResponse)} />
      </MetricGrid>
      <p className="m-0 text-xs text-muted">{t('stat.whole')}</p>
    </div>
  );

  return (
    <Workbench
      stage={stage}
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="dispatch.c" />,
        },
        {
          id: 'inputs',
          label: tg('panel.inputs'),
          content: (
            <div className="flex flex-col gap-3">
              <ScenarioTabs
                label={t('in.preset')}
                value={preset.id}
                onChange={(id) => {
                  const p = PRESETS.find((x) => x.id === id)!;
                  setUrlPreset(id);
                  setQuantumSetting(String(p.quantum), true);
                }}
                scenarios={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
              />
              {/* only time sharing uses a slice */}
              {mode === 'timeshare' && (
                <NumberSlider
                  label={t('in.quantum')}
                  value={input.quantum}
                  min={1}
                  max={LIMITS.maxQuantum}
                  onChange={setQuantum}
                />
              )}
            </div>
          ),
        },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <div className="flex flex-col gap-2">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="text-left text-muted">
                    <th className="py-1 pr-2 font-medium">{t('cmp.mode')}</th>
                    <th className="py-1 pr-2 font-medium">{t('stat.util')}</th>
                    <th className="py-1 pr-2 font-medium">{t('stat.turnaround')}</th>
                    <th className="py-1 font-medium">{t('stat.response')}</th>
                  </tr>
                </thead>
                <tbody>
                  {sums.map(({ m, s }) => (
                    <tr key={m} className="border-t border-border/60">
                      <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                        {t(`mode.${m}` as StringKey)}
                      </th>
                      <td className="py-1.5 pr-2 font-mono">{Math.round(s.utilization * 100)}%</td>
                      <td className="py-1.5 pr-2 font-mono">{f(s.avgTurnaround)}</td>
                      <td className="py-1.5 font-mono">{f(s.avgResponse)}</td>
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
