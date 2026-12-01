import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { NumberSlider } from '@/components/NumberSlider';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { CODE, FILE } from './code';
import { cost, LIMITS, METHODS, normalize, simulate, type Input, type Method } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function AccessMethodsLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [method, setMethod] = useLessonParam<Method>('method', 'sequential', METHODS);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [presetId, setPresetId] = useState<string>(urlPreset);
  const init = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  const [vals, setVals] = useState({ n: init.n, b: init.b, k: init.k });
  const input: Input = useMemo(() => normalize({ method, ...vals }), [method, vals]);
  const trace = useMemo(() => simulate(input), [input]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;
  const costs = useMemo(() => cost(input), [input]);

  const custom = (next: Partial<typeof vals>) => {
    setPresetId('');
    setUrlPreset(null);
    setVals((v) => ({ ...v, ...next }));
  };

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('method.label')}
        value={method}
        onChange={(m) => setMethod(m as Method)}
        scenarios={METHODS.map((m) => ({ id: m, label: t(`method.${m}` as StringKey) }))}
      />
      <Stage state={step.state} indexed={method === 'indexed'} t={t} />
    </div>
  );

  const inputs = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('preset.label')}
        value={presetId}
        onChange={(id) => {
          const p = PRESETS.find((x) => x.id === id)!;
          setPresetId(id);
          setUrlPreset(id);
          setVals({ n: p.n, b: p.b, k: p.k });
        }}
        scenarios={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
      />
      <NumberSlider
        label={t('in.n')}
        value={input.n}
        min={1}
        max={LIMITS.maxN}
        onChange={(n) => custom({ n, k: Math.min(vals.k, n) })}
      />
      <NumberSlider
        label={t('in.b')}
        value={input.b}
        min={1}
        max={LIMITS.maxB}
        onChange={(b) => custom({ b })}
      />
      <NumberSlider
        label={t('in.k')}
        value={input.k}
        min={1}
        max={input.n}
        onChange={(k) => custom({ k })}
      />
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
          content: <CodePanel code={CODE[method]} active={step.marks} title={FILE[method]} />,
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
                    <th className="py-1 pr-2 font-medium">{t('cmp.method')}</th>
                    <th className="py-1 font-medium">{t('cmp.reads')}</th>
                  </tr>
                </thead>
                <tbody>
                  {METHODS.map((m) => (
                    <tr key={m} className="border-t border-border/60">
                      <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                        {t(`method.${m}` as StringKey)}
                      </th>
                      <td className="py-1.5 font-mono">{costs[m]}</td>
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
