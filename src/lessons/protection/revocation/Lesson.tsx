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
import { DOMS, LIMITS, METHODS, SIMS, type Dom, type Method } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

export default function RevocationLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [method, setMethod] = useLessonParam<Method>('method', 'indirect', METHODS);
  const log = useActionLog(PRESETS, LIMITS.maxActions, SIMS[method]);
  const { step } = log;
  // Branching from an earlier step is still allowed when the log is full.
  const full = !log.canDispatch;
  const [who, setWho] = useState<Dom>('D2');
  const [to, setTo] = useState<Dom | 'all'>('D3');
  const whoId = useId();
  const toId = useId();

  const btn = (label: string, onClick: () => void, disabled = false) => (
    <button type="button" className="btn" disabled={full || disabled} onClick={onClick}>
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
        label={t('method.label')}
        value={method}
        onChange={(m) => setMethod(m as Method)}
        scenarios={METHODS.map((m) => ({ id: m, label: t(`method.${m}` as StringKey) }))}
      />
      <p className="m-0 text-sm text-muted">{t(`method.${method}.desc` as StringKey)}</p>
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1">
          <label htmlFor={whoId} className="text-xs text-muted">
            {t('act.who')}
          </label>
          <select
            id={whoId}
            className="input w-24"
            value={who}
            onChange={(e) => setWho(e.target.value as Dom)}
          >
            {DOMS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={toId} className="text-xs text-muted">
            {t('act.to')}
          </label>
          <select
            id={toId}
            className="input w-24"
            value={to}
            onChange={(e) => setTo(e.target.value as Dom | 'all')}
          >
            {DOMS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
            <option value="all">{t('act.all')}</option>
          </select>
        </div>
        {btn(
          `${t('act.grant')} ${who} → ${to === 'all' ? '…' : to}`,
          () => to !== 'all' && log.dispatch({ kind: 'grant', from: who, to }),
          to === 'all',
        )}
        {btn(`${t('act.use')} ${who}`, () => log.dispatch({ kind: 'use', dom: who }))}
        {btn(`${t('act.revoke')} ${to === 'all' ? t('act.all') : to}`, () =>
          log.dispatch({ kind: 'revoke', target: to }),
        )}
        {btn(t('act.tick'), () => log.dispatch({ kind: 'tick' }))}
        {btn(`${t('act.reacquire')} ${who}`, () => log.dispatch({ kind: 'reacquire', dom: who }))}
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
          content: <CodePanel code={code} active={step.marks} title="revoke.txt" lang="plain" />,
        },
      ]}
    />
  );
}
