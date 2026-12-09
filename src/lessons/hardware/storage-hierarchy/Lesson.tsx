import { Fragment, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { LEVELS, WORKLOADS, humanTime, realTime, simulate, type WorkloadId } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

export default function StorageHierarchyLesson() {
  const { t: tg, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [workload, setWorkload] = useLessonParam<WorkloadId>('workload', 'locality', WORKLOADS);
  const [scale, setScale] = useState<'real' | 'human'>('human');
  const trace = useMemo(() => simulate(workload), [workload]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const nf = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: n >= 100 ? 0 : 1 });

  const ladder = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('scale.label')}
        value={scale}
        onChange={(s) => setScale(s as 'real' | 'human')}
        scenarios={(['human', 'real'] as const).map((s) => ({
          id: s,
          label: t(`scale.${s}` as StringKey),
        }))}
      />
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="text-left text-muted">
            <th className="py-1 pr-2 font-medium">{t('tbl.level')}</th>
            <th className="py-1 font-medium">{t('tbl.time')}</th>
          </tr>
        </thead>
        <tbody>
          {LEVELS.map((l, i) => {
            const group = 'group' in l ? l.group : null;
            const prev = LEVELS[i - 1];
            const startsGroup =
              group !== null && (!prev || !('group' in prev) || prev.group !== group);
            const text =
              scale === 'real'
                ? (() => {
                    const r = realTime(l.ns);
                    return `${nf(r.value)} ${r.unit}`;
                  })()
                : (() => {
                    const h = humanTime(l.ns);
                    return `${nf(h.value)} ${t(`unit.${h.unit}` as StringKey)}`;
                  })();
            const row = (
              <tr key={l.id} className="border-t border-border/60">
                <th scope="row" className="py-1.5 pr-2 text-left font-normal">
                  {t(`level.${l.id}` as StringKey)}
                </th>
                <td className="py-1.5 tabular-nums">{text}</td>
              </tr>
            );
            // Fix16 L-U01-06: the network rows are a group of their own, not the next storage level
            return startsGroup ? (
              <Fragment key={l.id}>
                <tr className="border-t-2 border-border">
                  <th
                    colSpan={2}
                    scope="colgroup"
                    className="pt-2 pb-1 text-left font-medium text-muted"
                  >
                    {t('tbl.network')}
                  </th>
                </tr>
                {row}
              </Fragment>
            ) : (
              row
            );
          })}
        </tbody>
      </table>
      <p className="m-0 text-xs text-muted">{t('ladder.note')}</p>
    </div>
  );

  return (
    <Workbench
      stage={
        <div className="flex flex-col gap-3">
          <ScenarioTabs
            label={t('workload.label')}
            value={workload}
            onChange={(w) => setWorkload(w as WorkloadId)}
            scenarios={PRESETS.map((p) => ({ id: p.id, label: p.label[locale] }))}
          />
          <Stage state={step.state} workloadId={workload} t={t} />
        </div>
      }
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="cachehier.c" />,
        },
        { id: 'ladder', label: t('panel.ladder'), content: ladder },
      ]}
    />
  );
}
