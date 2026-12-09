import { useId, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { PresetStrip } from '@/components/PresetStrip';
import { useActionLog } from '@/components/useActionLog';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { LIMITS, SLOTS, STEP_MB, simulate, type SwapNote } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

/** The sentence appended when a step starts, stops or changes host swapping (see `swapNoteOf`). */
const SWAP_NOTE: Record<SwapNote, StringKey> = {
  starts: 'step.hostSwapStarts',
  stops: 'step.hostSwapStops',
  now: 'step.hostSwapNow',
};

export default function VmMemoryLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const log = useActionLog(PRESETS, LIMITS.maxActions, simulate);
  const { step } = log;
  const note = step.narration.params?.swapNote as SwapNote | undefined;
  // Branching from an earlier step is still allowed when the log is full.
  const full = !log.canDispatch;
  const [vm, setVm] = useState(0);
  const vmId = useId();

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
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1">
          <label htmlFor={vmId} className="text-xs text-muted">
            {t('act.vm')}
          </label>
          <select
            id={vmId}
            className="input w-20"
            value={vm}
            onChange={(e) => setVm(Number(e.target.value))}
          >
            {Array.from({ length: SLOTS }, (_, i) => (
              <option key={i} value={i}>
                {i + 1}
              </option>
            ))}
          </select>
        </div>
        {btn(t('act.start'), () => log.dispatch({ kind: 'start', vm }), true)}
        {btn(t('act.stop'), () => log.dispatch({ kind: 'stop', vm }))}
        {btn(t('act.demandUp'), () => log.dispatch({ kind: 'demand', vm, delta: STEP_MB }))}
        {btn(t('act.demandDown'), () => log.dispatch({ kind: 'demand', vm, delta: -STEP_MB }))}
        {btn(t('act.balloonUp'), () => log.dispatch({ kind: 'balloon', vm, delta: STEP_MB }))}
        {btn(t('act.balloonDown'), () => log.dispatch({ kind: 'balloon', vm, delta: -STEP_MB }))}
        {btn(step.state.ksm ? t('act.ksmOff') : t('act.ksmOn'), () =>
          log.dispatch({ kind: 'ksm', on: !step.state.ksm }),
        )}
        {btn(t('act.cow'), () => log.dispatch({ kind: 'cow', vm }))}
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
      narration={
        t(step.narration.key, step.narration.params) +
        (note ? `${locale === 'zh-TW' ? '' : ' '}${t(SWAP_NOTE[note], step.narration.params)}` : '')
      }
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: (
            <CodePanel code={code} active={step.marks} title="vmm-memory.txt" lang="plain" />
          ),
        },
      ]}
    />
  );
}
