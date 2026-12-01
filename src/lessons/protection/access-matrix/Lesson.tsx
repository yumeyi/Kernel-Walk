import { useId, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { PresetStrip } from '@/components/PresetStrip';
import { useActionLog } from '@/components/useActionLog';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { DOMS, LIMITS, OBJS, RIGHTS, simulate, type Dom, type Obj, type Right } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings } from './strings';

export default function AccessMatrixLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const log = useActionLog(PRESETS, LIMITS.maxActions, simulate);
  const { step } = log;
  // Branching from an earlier step is still allowed when the log is full.
  const full = !log.canDispatch;
  const [right, setRight] = useState<Right>('read');
  const [obj, setObj] = useState<Obj>('F1');
  const [dom, setDom] = useState<Dom>('D2');
  const [copyable, setCopyable] = useState(false);
  const rightId = useId();
  const objId = useId();
  const domId = useId();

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
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={rightId} className="text-xs text-muted">
            {t('act.right')}
          </label>
          <select
            id={rightId}
            className="input w-28"
            value={right}
            onChange={(e) => setRight(e.target.value as Right)}
          >
            {RIGHTS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={objId} className="text-xs text-muted">
            {t('act.obj')}
          </label>
          <select
            id={objId}
            className="input w-28"
            value={obj}
            onChange={(e) => setObj(e.target.value as Obj)}
          >
            {OBJS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={domId} className="text-xs text-muted">
            {t('act.dom')}
          </label>
          <select
            id={domId}
            className="input w-24"
            value={dom}
            onChange={(e) => setDom(e.target.value as Dom)}
          >
            {DOMS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-1.5 pb-2 text-xs">
          <input
            type="checkbox"
            checked={copyable}
            onChange={(e) => setCopyable(e.target.checked)}
          />
          {t('act.copyable')}
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {btn(t('act.access'), () => log.dispatch({ kind: 'access', right, obj }), true)}
        {btn(`${t('act.switch')} ${dom}`, () => log.dispatch({ kind: 'switch', to: dom }))}
        {btn(`${t('act.copy')} ${dom}`, () => log.dispatch({ kind: 'copy', right, obj, to: dom }))}
        {btn(`${t('act.grant')} → ${dom}`, () =>
          log.dispatch({ kind: 'grant', right, obj, to: dom, copyable }),
        )}
        {btn(t('act.delete', { dom }), () =>
          log.dispatch({ kind: 'delete', right, obj, from: dom }),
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
          content: <CodePanel code={code} active={step.marks} title="matrix.txt" lang="plain" />,
        },
      ]}
    />
  );
}
