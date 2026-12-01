import { useId, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { prevState } from '@/components/delta';
import { Player } from '@/components/Player';
import { PresetStrip } from '@/components/PresetStrip';
import { useActionLog } from '@/components/useActionLog';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { LIMITS, simulate, type FileName } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings } from './strings';

export default function OpenFileTablesLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const log = useActionLog(PRESETS, LIMITS.maxActions, simulate);
  const { step } = log;
  // Branching from an earlier step is still allowed when the log is full.
  const full = !log.canDispatch;
  const state = step.state;
  const [procSel, setProcSel] = useState(0);
  const [fdSel, setFdSel] = useState<number | null>(null);
  const [file, setFile] = useState<FileName>('notes');
  const procId = useId();
  const fdId = useId();
  const fileId = useId();

  const proc = state.procs[Math.min(procSel, state.procs.length - 1)]!;
  const procIdx = state.procs.indexOf(proc);
  const fd = proc.fds.find((d) => d.fd === fdSel)?.fd ?? proc.fds[0]?.fd ?? null;
  const hasFd = fd !== null;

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
          <label htmlFor={procId} className="text-xs text-muted">
            {t('act.proc')}
          </label>
          <select
            id={procId}
            className="input w-28"
            value={procIdx}
            onChange={(e) => setProcSel(Number(e.target.value))}
          >
            {state.procs.map((p, i) => (
              <option key={p.pid} value={i}>
                {p.pid}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={fileId} className="text-xs text-muted">
            {t('act.file')}
          </label>
          <select
            id={fileId}
            className="input w-32"
            value={file}
            onChange={(e) => setFile(e.target.value as FileName)}
          >
            <option value="notes">{t('file.notes')}</option>
            <option value="log">{t('file.log')}</option>
          </select>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'open', proc: procIdx, file })}
        >
          {t('act.open')}
        </button>
        <div className="flex flex-col gap-1">
          <label htmlFor={fdId} className="text-xs text-muted">
            {t('act.fd')}
          </label>
          <select
            id={fdId}
            className="input w-20"
            value={fd ?? ''}
            disabled={!hasFd}
            onChange={(e) => setFdSel(Number(e.target.value))}
          >
            {proc.fds.map((d) => (
              <option key={d.fd} value={d.fd}>
                {d.fd}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="btn"
          disabled={full || !hasFd}
          onClick={() => log.dispatch({ kind: 'read', proc: procIdx, fd: fd! })}
        >
          {t('act.read')}
        </button>
        <button
          type="button"
          className="btn"
          disabled={full || !hasFd}
          onClick={() => log.dispatch({ kind: 'dup', proc: procIdx, fd: fd! })}
        >
          {t('act.dup')}
        </button>
        <button
          type="button"
          className="btn"
          disabled={full || !hasFd}
          onClick={() => log.dispatch({ kind: 'close', proc: procIdx, fd: fd! })}
        >
          {t('act.close')}
        </button>
        <button
          type="button"
          className="btn"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'fork', proc: procIdx })}
        >
          {t('act.fork')}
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
      <Stage state={state} prev={prevState(log.trace, log.player.index)} t={t} />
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
          content: <CodePanel code={code} active={step.marks} title="shareoff.c" />,
        },
      ]}
    />
  );
}
