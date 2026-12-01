import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { prevState } from '@/components/delta';
import { Player } from '@/components/Player';
import { PresetStrip } from '@/components/PresetStrip';
import { useActionLog } from '@/components/useActionLog';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { LIMITS, simulate, type Action } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const BUTTONS: { id: string; action: Action; primary?: boolean }[] = [
  { id: 'act.submit', action: { kind: 'submit' }, primary: true },
  { id: 'act.admit', action: { kind: 'admit' } },
  { id: 'act.dispatch', action: { kind: 'dispatch' } },
  { id: 'act.timeout', action: { kind: 'timeout' } },
  { id: 'act.io.disk', action: { kind: 'io', device: 'disk' } },
  { id: 'act.io.net', action: { kind: 'io', device: 'net' } },
  { id: 'act.ioDone.disk', action: { kind: 'ioDone', device: 'disk' } },
  { id: 'act.ioDone.net', action: { kind: 'ioDone', device: 'net' } },
  { id: 'act.swapOut', action: { kind: 'swapOut' } },
  { id: 'act.swapIn', action: { kind: 'swapIn' } },
  { id: 'act.exit', action: { kind: 'exit' } },
];

export default function SchedulingQueuesLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const log = useActionLog(PRESETS, LIMITS.maxActions, simulate);
  const { step } = log;
  // Branching from an earlier step is still allowed when the log is full.
  const full = !log.canDispatch;

  const stage = (
    <div className="flex flex-col gap-3">
      <PresetStrip
        label={tg('panel.presets')}
        items={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
        active={log.activePreset}
        onSelect={log.loadPreset}
      />
      <div className="flex flex-wrap gap-1.5">
        {BUTTONS.map((b) => (
          <button
            key={b.id}
            type="button"
            className={`btn text-xs ${b.primary ? 'btn-primary' : ''}`}
            disabled={full}
            onClick={() => log.dispatch(b.action)}
          >
            {t(b.id as StringKey)}
          </button>
        ))}
        <button
          type="button"
          className="btn text-xs"
          disabled={log.player.index === 0}
          onClick={log.undo}
        >
          {t('act.undo')}
        </button>
        <button
          type="button"
          className="btn text-xs"
          disabled={log.actions.length === 0}
          onClick={log.clear}
        >
          {t('act.clear')}
        </button>
      </div>
      {full && <p className="m-0 text-xs text-warn">{t('act.limit', { n: LIMITS.maxActions })}</p>}
      <Stage state={step.state} prev={prevState(log.trace, log.player.index)} t={t} />
    </div>
  );

  return (
    <Workbench
      stage={stage}
      controls={<Player player={log.player} />}
      notice={<ActionLogNotice log={log} />}
      narration={t(step.narration.key, { ...step.narration.params, m: LIMITS.memory })}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="queues.c" />,
        },
        {
          id: 'sched',
          label: t('panel.sched'),
          content: (
            <div className="flex flex-col gap-3 text-sm">
              {(['long', 'short', 'medium'] as const).map((k) => (
                <div key={k}>
                  <p className="m-0 font-semibold">{t(`sched.${k}` as StringKey)}</p>
                  <p className="m-0 text-xs">{t(`sched.${k}.d` as StringKey)}</p>
                </div>
              ))}
            </div>
          ),
        },
      ]}
    />
  );
}
