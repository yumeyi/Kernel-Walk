import { useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberSlider } from '@/components/NumberSlider';
import { Player } from '@/components/Player';
import { PresetStrip } from '@/components/PresetStrip';
import { useActionLog } from '@/components/useActionLog';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { LIMITS, NUMA, UMA_NS, averageLatency, simulate, type Action } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings } from './strings';

export default function MultiprocessorArchitectureLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const log = useActionLog(PRESETS, LIMITS.maxActions, simulate);
  const { step } = log;
  // Branching from an earlier step is still allowed when the log is full.
  const full = !log.canDispatch;
  const [pct, setPct] = useState(70);
  const avg = averageLatency({ localFraction: pct / 100 });
  const nf = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 0 });

  const stage = (
    <div className="flex flex-col gap-3">
      <PresetStrip
        label={tg('panel.presets')}
        items={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
        active={log.activePreset}
        onSelect={log.loadPreset}
      />
      <div className="flex flex-wrap gap-2">
        {[0, 1].map((core) =>
          (['read', 'write'] as const).map((kind) => (
            <button
              key={`${core}${kind}`}
              type="button"
              className={kind === 'write' ? 'btn btn-primary' : 'btn'}
              disabled={full}
              onClick={() => log.dispatch({ kind, core } as Action)}
            >
              {t('core.act', { n: core + 1, act: t(`act.${kind}`) })}
            </button>
          )),
        )}
        <button type="button" className="btn" disabled={log.player.index === 0} onClick={log.undo}>
          {t('act.undo')}
        </button>
        <button
          type="button"
          className="btn"
          disabled={log.actions.length === 0}
          onClick={log.clear}
        >
          {t('act.clear')}
        </button>
      </div>
      {full && <p className="m-0 text-xs text-warn">{t('act.limit', { n: LIMITS.maxActions })}</p>}
      <Stage state={step.state} t={t} />
    </div>
  );

  const numa = (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-xs text-muted">{t('numa.intro')}</p>
      <NumberSlider
        label={t('numa.fraction')}
        value={pct}
        min={0}
        max={100}
        unit="%"
        onChange={setPct}
      />
      <MetricGrid>
        <Metric label={t('numa.local')} value={`${NUMA.local} ns`} />
        <Metric label={t('numa.remote')} value={`${NUMA.remote} ns`} />
        <Metric label={t('numa.uma')} value={`${UMA_NS} ns`} />
        <Metric label={t('numa.average')} value={`${nf(avg)} ns`} />
      </MetricGrid>
      <p className="m-0 text-xs text-muted">{t('numa.note')}</p>
    </div>
  );

  return (
    <Workbench
      stage={stage}
      controls={<Player player={log.player} />}
      notice={<ActionLogNotice log={log} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="mesi.c" />,
        },
        { id: 'numa', label: t('panel.numa'), content: numa },
      ]}
    />
  );
}
