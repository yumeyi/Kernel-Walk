import { useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { FormulaView } from '@/components/FormulaView';
import { GroupExplorer } from '@/components/GroupExplorer';
import { InlineCode } from '@/components/InlineCode';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberSlider } from '@/components/NumberSlider';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { useSelectionParam } from '@/components/useSelectionParam';
import { GROUPS, ITEMS, type Group } from './model';
import {
  LIMITS,
  PRESETS as POLICY,
  evaluate,
  matchingPreset,
  presetInput,
  verdict,
} from './policy';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

export default function OsServicesLesson() {
  const { tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [group, setGroup] = useLessonParam<Group>('view', 'user', GROUPS);
  const [selected, setSelected] = useSelectionParam();
  const [q, setQ] = useState(20);
  const [n, setN] = useState(4);
  const [switchUs, setSwitchUs] = useState<number>(LIMITS.switchUs);
  const r = evaluate({ quantumMs: q, tasks: n, switchUs });
  const nf = (v: number, d = 2) => v.toLocaleString(locale, { maximumFractionDigits: d });
  // Significant digits, so a tiny but non-zero overhead (0.005 %) does not print as 0 %.
  const sig = (v: number) => v.toLocaleString(locale, { maximumSignificantDigits: 3 });
  // Inputs are echoed in full (a typed 0.1234 ms stays 0.1234), so the substituted formula matches the result.
  const qText = nf(q, 6);
  const sText = nf(switchUs / 1000, 3); // switchUs is a whole number of µs
  const v = verdict(r);

  const policy = (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-xs text-muted">{t('policy.intro')}</p>
      <ScenarioTabs
        label={t('panel.policy')}
        value={matchingPreset({ quantumMs: q, tasks: n, switchUs })}
        onChange={(id) => {
          // a preset sets every input, so its verdict is the one its name promises
          const p = presetInput(id)!;
          setQ(p.quantumMs);
          setN(p.tasks);
          setSwitchUs(p.switchUs);
        }}
        scenarios={POLICY.map((p) => ({
          id: p.id,
          label: t(`policy.preset.${p.id}` as StringKey),
        }))}
      />
      <NumberSlider
        label={t('policy.q')}
        value={q}
        min={LIMITS.minQ}
        max={LIMITS.maxQ}
        log
        unit="ms"
        onChange={setQ}
      />
      <NumberSlider
        label={t('policy.n')}
        value={n}
        min={LIMITS.minTasks}
        max={LIMITS.maxTasks}
        integer
        onChange={setN}
      />
      <NumberSlider
        label={t('policy.s')}
        value={switchUs}
        min={1}
        max={100}
        integer
        unit="µs"
        onChange={setSwitchUs}
      />
      <MetricGrid>
        <Metric label={t('policy.overhead')} value={`${sig(r.overhead * 100)}%`} />
        <Metric label={t('policy.wait')} value={`${nf(r.worstWaitMs, 3)} ms`} />
      </MetricGrid>
      <FormulaView
        lines={[
          { lhs: t('policy.formula.overhead'), rhs: 's ÷ (q + s)' },
          {
            rhs: `${sText} ÷ (${qText} + ${sText}) = ${sig(r.overhead * 100)}%`,
            result: true,
          },
          { lhs: t('policy.formula.wait'), rhs: '(n − 1) × q + n × s' },
          {
            rhs: `${n - 1} × ${qText} + ${n} × ${sText} = ${nf(r.worstWaitMs, 3)} ms`,
            result: true,
          },
        ]}
      />
      <p className="m-0 text-sm">{t(`policy.verdict.${v}` as StringKey)}</p>
    </div>
  );

  return (
    <Workbench
      stage={
        <GroupExplorer
          groupLabel={t('group.label')}
          groups={GROUPS.map((g) => ({ id: g, label: t(`group.${g}` as StringKey) }))}
          group={group}
          onGroup={(g) => setGroup(g as Group)}
          selected={selected}
          onSelect={setSelected}
          diagramLabel={t('diagram.label')}
          hint={t('detail.hint')}
          items={ITEMS.map((i) => ({
            id: i.id,
            group: i.group,
            label: tl(i.name),
            sub: tl(i.sub),
            tone: i.tone,
            details: [
              { label: t('detail.what'), text: tl(i.what) },
              { label: t('detail.example'), text: tl(i.example) },
              { label: t('detail.where'), text: tl(i.where) },
            ],
          }))}
        />
      }
      panels={[
        {
          id: 'tour',
          label: t('panel.tour'),
          content: (
            <div className="flex flex-col gap-2">
              <p className="m-0 text-xs text-muted">{t('tour.intro')}</p>
              {PRESETS.map((p) => {
                const on = group === p.group && selected === p.select;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    className={`btn justify-start text-left text-sm font-normal ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                    onClick={() => {
                      setGroup(p.group);
                      setSelected(p.select);
                    }}
                  >
                    <InlineCode text={tl(p.question)} />
                  </button>
                );
              })}
            </div>
          ),
        },
        { id: 'policy', label: t('panel.policy'), content: policy },
      ]}
    />
  );
}
