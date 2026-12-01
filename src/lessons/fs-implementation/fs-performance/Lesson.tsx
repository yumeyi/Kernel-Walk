import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { NumberSlider } from '@/components/NumberSlider';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import {
  LIMITS,
  WORKLOADS,
  normalize,
  simulate,
  summary,
  type Input,
  type WorkloadId,
  type WriteMode,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function FsPerformanceLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [presetId, setPresetId] = useState<string>(urlPreset);
  const [raw, setRaw] = useState<Input>(
    (PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input,
  );
  const input = useMemo(() => normalize(raw), [raw]);
  const trace = useMemo(() => simulate(input), [input]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;
  const set = (patch: Partial<Input>) => {
    setPresetId('');
    setUrlPreset(null);
    setRaw((r) => ({ ...r, ...patch }));
  };
  const cur = useMemo(() => summary(input), [input]);
  const base = useMemo(
    () => summary({ ...input, readAhead: 0, freeBehind: false, write: 'sync' }),
    [input],
  );

  const inputs = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('in.preset')}
        value={presetId}
        onChange={(id) => {
          const p = PRESETS.find((x) => x.id === id)!;
          setPresetId(id);
          setUrlPreset(id);
          setRaw(p.input);
        }}
        scenarios={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
      />
      <ScenarioTabs
        label={t('workload.label')}
        value={input.workload}
        onChange={(w) => set({ workload: w as WorkloadId })}
        scenarios={WORKLOADS.map((w) => ({ id: w, label: t(`workload.${w}` as StringKey) }))}
      />
      <NumberSlider
        label={t('in.cache')}
        value={input.cache}
        min={LIMITS.minCache}
        max={LIMITS.maxCache}
        onChange={(cache) => set({ cache })}
      />
      <NumberSlider
        label={t('in.ra')}
        value={input.readAhead}
        min={0}
        max={LIMITS.maxReadAhead}
        onChange={(readAhead) => set({ readAhead })}
      />
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={input.freeBehind}
          onChange={(e) => set({ freeBehind: e.target.checked })}
        />
        {t('in.fb')}
      </label>
      <ScenarioTabs
        label={t('write.label')}
        value={input.write}
        onChange={(w) => set({ write: w as WriteMode })}
        scenarios={(['sync', 'async'] as const).map((w) => ({
          id: w,
          label: t(`write.${w}` as StringKey),
        }))}
      />
    </div>
  );

  const rows: [StringKey, number, number][] = [
    ['stat.time', base.time, cur.time],
    ['stat.hits', base.hits, cur.hits],
    ['stat.reads', base.diskReads, cur.diskReads],
    ['stat.writes', base.diskWrites, cur.diskWrites],
  ];

  return (
    <Workbench
      stage={<Stage state={step.state} input={input} t={t} />}
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="cachesim.c" />,
        },
        { id: 'inputs', label: tg('panel.inputs'), content: inputs },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <div className="flex flex-col gap-2">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="py-1 pr-2 font-medium">{t('cmp.metric')}</th>
                    <th className="py-1 pr-2 font-medium">{t('cmp.base')}</th>
                    <th className="py-1 font-medium">{t('cmp.current')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([k, a, b]) => (
                    <tr key={k} className="border-t border-border/60">
                      <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                        {t(k)}
                      </th>
                      <td className="py-1.5 pr-2 font-mono">{a}</td>
                      <td className="py-1.5 font-mono">{b}</td>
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
