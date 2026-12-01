import { useMemo } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { NumberSlider } from '@/components/NumberSlider';
import { Player } from '@/components/Player';
import { PresetStrip } from '@/components/PresetStrip';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { ALGOS, LIMITS, messagesPerEntry, normalizeN, simulate, type Algo } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const N_VALUES = Array.from({ length: LIMITS.maxN - LIMITS.minN + 1 }, (_, i) =>
  String(LIMITS.minN + i),
);

export default function DistributedCoordinationLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [algo, setAlgo] = useLessonParam<Algo>('algo', 'central', ALGOS);
  // n is a URL parameter so a reload or a shared link keeps the process count.
  const [nParam, setNParam] = useLessonParam('n', '5', N_VALUES);
  const n = Number(nParam);
  const setN = (v: number) => setNParam(String(normalizeN(v)));
  const input = useMemo(() => ({ algo, n }), [algo, n]);
  const trace = useMemo(() => simulate(input), [input]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const nn = normalizeN(n);

  const stage = (
    <div className="flex flex-col gap-3">
      <PresetStrip
        label={tg('panel.presets')}
        items={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
        active={PRESETS.find((p) => p.input.algo === algo && p.input.n === nn)?.id ?? null}
        onSelect={(id) => {
          const p = PRESETS.find((x) => x.id === id);
          if (p) {
            setAlgo(p.input.algo);
            setN(p.input.n);
          }
        }}
      />
      <ScenarioTabs
        label={t('algo.label')}
        value={algo}
        onChange={(a) => setAlgo(a as Algo)}
        scenarios={ALGOS.map((a) => ({ id: a, label: t(`algo.${a}` as StringKey) }))}
      />
      <Stage state={step.state} t={t} algo={algo} />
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
          content: (
            <CodePanel code={code} active={step.marks} title="coordination.txt" lang="plain" />
          ),
        },
        {
          id: 'inputs',
          label: t('panel.inputs'),
          content: (
            <div className="flex flex-col gap-3">
              <NumberSlider
                label={t('n.label')}
                value={nn}
                min={LIMITS.minN}
                max={LIMITS.maxN}
                onChange={(v) => setN(Math.round(v))}
              />
              <div className="text-xs">
                <p className="label m-0 mb-1">{t('cmp.title', { n: nn })}</p>
                <ul className="m-0 list-none p-0">
                  <li>{t('cmp.central')}</li>
                  <li>{t('cmp.ricart', { v: messagesPerEntry('ricart', nn)!.best })}</li>
                  <li>{t('cmp.token', { v: messagesPerEntry('token', nn)!.worst })}</li>
                </ul>
              </div>
            </div>
          ),
        },
      ]}
    />
  );
}
