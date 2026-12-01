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
import { CLIENTS, LIMITS, MODES, SIMS, type Client, type Mode } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

export default function DistributedFileSystemsLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [mode, setMode] = useLessonParam<Mode>('fs', 'nfs', MODES);
  const log = useActionLog(PRESETS, LIMITS.maxActions, SIMS[mode]);
  const { step } = log;
  // Branching from an earlier step is still allowed when the log is full.
  const full = !log.canDispatch;
  const [client, setClient] = useState<Client>('A');
  const clientId = useId();

  const btn = (label: string, onClick: () => void, primary = false) => (
    <button
      type="button"
      className={`btn ${primary ? 'btn-primary' : ''}`}
      disabled={full}
      onClick={onClick}
    >
      {label}
    </button>
  );

  const stage = (
    <div className="flex flex-col gap-3">
      <PresetStrip
        label={tg('panel.presets')}
        items={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
        active={log.activePreset}
        onSelect={log.loadPreset}
      />
      <ScenarioTabs
        label={t('mode.label')}
        value={mode}
        onChange={(m) => setMode(m as Mode)}
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
      />
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1">
          <label htmlFor={clientId} className="text-xs text-muted">
            {t('act.client')}
          </label>
          <select
            id={clientId}
            className="input w-20"
            value={client}
            onChange={(e) => setClient(e.target.value as Client)}
          >
            {CLIENTS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        {btn(t('act.open'), () => log.dispatch({ kind: 'open', client }), true)}
        {btn(t('act.read'), () => log.dispatch({ kind: 'read', client }))}
        {btn(t('act.write'), () => log.dispatch({ kind: 'write', client }))}
        {btn(t('act.close'), () => log.dispatch({ kind: 'close', client }))}
        {btn(t('act.tick'), () => log.dispatch({ kind: 'tick' }))}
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
      narration={t(
        step.narration.key,
        typeof step.narration.params?.who === 'string'
          ? {
              ...step.narration.params,
              who: step.narration.params.who.split(', ').join(t('list.sep')),
            }
          : step.narration.params,
      )}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="dfs.txt" lang="plain" />,
        },
      ]}
    />
  );
}
