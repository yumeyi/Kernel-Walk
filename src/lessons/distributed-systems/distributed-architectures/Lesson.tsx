import { useId, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { PresetStrip } from '@/components/PresetStrip';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useActionLog } from '@/components/useActionLog';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { ARCHS, LIMITS, NODES, SIMS, type Arch } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

export default function DistributedArchitecturesLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [arch, setArch] = useLessonParam<Arch>('arch', 'cs', ARCHS);
  const log = useActionLog(PRESETS, LIMITS.maxActions, SIMS[arch]);
  const { step } = log;
  // Branching from an earlier step is still allowed when the log is full.
  const full = !log.canDispatch;
  const [node, setNode] = useState(0);
  const nodeId = useId();
  const names = NODES[arch];
  const safeNode = Math.min(node, names.length - 1);

  const stage = (
    <div className="flex flex-col gap-3">
      <PresetStrip
        label={tg('panel.presets')}
        items={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
        active={log.activePreset}
        onSelect={log.loadPreset}
      />
      <ScenarioTabs
        label={t('arch.label')}
        value={arch}
        onChange={(a) => setArch(a as Arch)}
        scenarios={ARCHS.map((a) => ({ id: a, label: t(`arch.${a}` as StringKey) }))}
      />
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1">
          <label htmlFor={nodeId} className="text-xs text-muted">
            {t('act.node')}
          </label>
          <select
            id={nodeId}
            className="input w-24"
            value={safeNode}
            onChange={(e) => setNode(Number(e.target.value))}
          >
            {names.map((n, i) => (
              <option key={n} value={i}>
                {n}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'fail', node: safeNode })}
        >
          {t('act.fail')}
        </button>
        <button
          type="button"
          className="btn"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'repair', node: safeNode })}
        >
          {t('act.repair')}
        </button>
        <button
          type="button"
          className="btn"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'tick' })}
        >
          {t('act.tick')}
        </button>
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
          content: <CodePanel code={code} active={step.marks} title="failover.txt" lang="plain" />,
        },
      ]}
    />
  );
}
