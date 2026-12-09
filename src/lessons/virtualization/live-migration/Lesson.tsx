import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { NumberSlider } from '@/components/NumberSlider';
import { Player } from '@/components/Player';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { LIMITS, normalize, simulate, stopcopyMs, type Input } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function LiveMigrationLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [activePreset, setActivePreset] = useState(urlPreset);
  const [input, setInput] = useState<Input>(() => ({
    ...(PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input,
  }));
  const trace = useMemo(() => simulate(input), [input]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const n = normalize(input);

  const set = (patch: Partial<Input>) => {
    setActivePreset('');
    setUrlPreset(null);
    // keep the normalized values, so a threshold cut to fit a small memory does not spring back
    setInput((i) => normalize({ ...i, ...patch }));
  };
  const slider = (
    key: keyof Input,
    label: 'in.memory' | 'in.bandwidth' | 'in.dirty' | 'in.threshold' | 'in.rounds' | 'in.throttle',
    unit: 'unit.mb' | 'unit.mbps' | 'unit.pct' | 'unit.rounds',
    log = false,
  ) => (
    <NumberSlider
      label={t(label)}
      value={n[key]}
      min={LIMITS[key][0]}
      // the stop-copy threshold must stay below the guest memory (normalize() enforces it)
      max={key === 'thresholdMB' ? Math.min(LIMITS[key][1], n.memoryMB - 1) : LIMITS[key][1]}
      integer={key === 'maxRounds'}
      unit={t(unit)}
      log={log}
      onChange={(v) => set({ [key]: v })}
    />
  );

  return (
    <Workbench
      stage={
        <Stage
          state={step.state}
          t={t}
          memoryMB={n.memoryMB}
          stopcopySeconds={stopcopyMs(n) / 1000}
        />
      }
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="migrate.txt" lang="plain" />,
        },
        {
          id: 'inputs',
          label: t('panel.inputs'),
          content: (
            <div className="flex flex-col gap-3">
              <p className="label m-0">{t('in.title')}</p>
              {slider('memoryMB', 'in.memory', 'unit.mb', true)}
              {slider('bandwidthMBps', 'in.bandwidth', 'unit.mbps', true)}
              {slider('dirtyMBps', 'in.dirty', 'unit.mbps')}
              {slider('thresholdMB', 'in.threshold', 'unit.mb', true)}
              {slider('maxRounds', 'in.rounds', 'unit.rounds')}
              {slider('throttlePct', 'in.throttle', 'unit.pct')}
            </div>
          ),
        },
        {
          id: 'presets',
          label: t('panel.presets'),
          content: (
            <div className="flex flex-col gap-2">
              {PRESETS.map((p) => {
                const on = activePreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    className={`btn justify-start text-left ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                    onClick={() => {
                      setActivePreset(p.id);
                      setUrlPreset(p.id);
                      setInput({ ...p.input });
                    }}
                  >
                    {tl(p.label)}
                  </button>
                );
              })}
            </div>
          ),
        },
      ]}
    />
  );
}
