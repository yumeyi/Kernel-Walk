import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { prevState } from '@/components/delta';
import { Metric, MetricGrid } from '@/components/Metric';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { metrics, MODES, normalize, simulate, type Machine, type Mode } from './engine';
import { InputsPanel } from './InputsPanel';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function HashedInvertedLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [mode, setMode] = useLessonParam<Mode>('mode', 'hashed', MODES);
  const [presetId, setPresetId] = useState<string>(urlPreset);
  const [machine, setMachine] = useState<Machine>(() =>
    structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).machine),
  );
  const norm = useMemo(() => normalize(machine), [machine]);
  const trace = useMemo(() => simulate(norm, mode), [norm, mode]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const now = useMemo(() => metrics(trace.slice(0, player.index + 1)), [trace, player.index]);

  return (
    <Workbench
      stage={
        <div className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <ScenarioTabs
              label={t('mode.label')}
              value={mode}
              onChange={(m) => setMode(m as Mode)}
              scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
            />
            <ScenarioTabs
              label={t('preset.label')}
              value={presetId}
              onChange={(id) => {
                const p = PRESETS.find((x) => x.id === id)!;
                setPresetId(id);
                setUrlPreset(id);
                setMachine(structuredClone(p.machine));
              }}
              scenarios={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
            />
          </div>
          <Stage
            machine={norm}
            mode={mode}
            state={step.state}
            prev={prevState(trace, player.index)}
            t={t}
          />
        </div>
      }
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code[mode]} active={step.marks} title="lookup.c" />,
        },
        {
          id: 'metrics',
          label: tg('panel.metrics'),
          content: (
            <MetricGrid>
              <Metric label={t('m.accesses')} value={now.accesses} />
              <Metric label={t('m.probes')} value={now.probes} />
              <Metric label={t('m.average')} value={now.average.toFixed(2)} />
              <Metric label={t('m.worst')} value={now.worst} />
              <Metric label={t('m.faults')} value={now.faults} />
            </MetricGrid>
          ),
        },
        {
          id: 'inputs',
          label: tg('panel.inputs'),
          content: (
            <InputsPanel
              machine={norm}
              onChange={(next) => {
                setPresetId('');
                setUrlPreset(null);
                setMachine(next);
              }}
              t={t}
            />
          ),
        },
      ]}
    />
  );
}
