import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { PresetStrip } from '@/components/PresetStrip';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { codeFor } from './code';
import { normalize, simulate, type Graph } from './engine';
import { InputsPanel } from './InputsPanel';
import { PRESETS } from './presets';
import { GraphView, VerdictPanel } from './Stage';
import { strings } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function ResourceAllocationGraphLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [presetId, setPresetId] = useState(urlPreset);
  const [graph, setGraph] = useState<Graph>(() =>
    structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).graph),
  );
  const norm = useMemo(() => normalize(graph), [graph]);
  const trace = useMemo(() => simulate(norm), [norm]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;

  return (
    <Workbench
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
                setGraph(structuredClone(p.graph));
              }
            }}
          />
          <GraphView state={step.state} t={t} />
          <VerdictPanel state={step.state} t={t} />
        </div>
      }
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={codeFor()} active={step.marks} title="rag.c" />,
        },
        {
          id: 'inputs',
          label: t('panel.model'),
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
                        setGraph(structuredClone(p.graph));
                      }}
                    >
                      {tl(p.label)}
                    </button>
                  );
                })}
              </div>
              <InputsPanel
                graph={norm}
                onChange={(next) => {
                  setPresetId('');
                  setUrlPreset(null);
                  setGraph(next);
                }}
                t={t}
              />
            </div>
          ),
        },
      ]}
    />
  );
}
