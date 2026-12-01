import { useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { FormulaView } from '@/components/FormulaView';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberSlider } from '@/components/NumberSlider';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { compute } from './engine';
import { PRESETS } from './presets';

const PRESET_IDS = PRESETS.map((p) => p.id);

/*
 * Calculator pattern: NumberSlider inputs → pure compute() → MetricGrid + FormulaView (+ LineChart).
 * Explorer pattern: an SVG diagram built from <Hotspot> regions + a detail panel; see
 * src/lessons/threads/thread-concept/ for a full example.
 * Calculator example: src/lessons/virtual-memory/paging-performance/.
 */
export default function TemplateStaticLesson() {
  const { t: tg, tl } = useI18n();
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [activePreset, setActivePreset] = useState(urlPreset);
  const initial = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  const [a, setA] = useState(initial.a);
  const [b, setB] = useState(initial.b);
  const r = compute(a, b);

  return (
    <Workbench
      stage={
        <div className="flex flex-col gap-3">
          <MetricGrid>
            <Metric label="a × b" value={r.product} />
          </MetricGrid>
          <FormulaView
            lines={[
              { lhs: 'p', rhs: 'a × b' },
              { rhs: `${a} × ${b}` },
              { rhs: r.product, result: true },
            ]}
          />
        </div>
      }
      panels={[
        {
          id: 'inputs',
          label: tg('panel.inputs'),
          content: (
            <div className="flex flex-col gap-3">
              {PRESETS.map((p) => {
                const on = activePreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    className={`btn ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                    onClick={() => {
                      setActivePreset(p.id);
                      setUrlPreset(p.id);
                      setA(p.a);
                      setB(p.b);
                    }}
                  >
                    {tl(p.label)}
                  </button>
                );
              })}
              <NumberSlider
                label="a"
                value={a}
                min={0}
                max={100}
                onChange={(v) => {
                  setActivePreset('');
                  setUrlPreset(null);
                  setA(v);
                }}
              />
              <NumberSlider
                label="b"
                value={b}
                min={0}
                max={100}
                onChange={(v) => {
                  setActivePreset('');
                  setUrlPreset(null);
                  setB(v);
                }}
              />
            </div>
          ),
        },
      ]}
    />
  );
}
