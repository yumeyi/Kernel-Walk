import { useId, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { PresetStrip } from '@/components/PresetStrip';
import { useActionLog } from '@/components/useActionLog';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import {
  CD_TARGETS,
  DEVS,
  LIMITS,
  LOOKUPS,
  POINTS,
  cdMenu,
  lookupMenu,
  simulate,
  type Dev,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings } from './strings';

export default function MountingLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const log = useActionLog(PRESETS, LIMITS.maxActions, simulate);
  const { step } = log;
  // Branching from an earlier step is still allowed when the log is full.
  const full = !log.canDispatch;
  const [dev, setDev] = useState<Dev>('usb');
  const [at, setAt] = useState<(typeof POINTS)[number]>('/mnt');
  const [path, setPath] = useState<string>(LOOKUPS[0]);
  const [cdPath, setCdPath] = useState<string>(CD_TARGETS[0]);
  const ids = [useId(), useId(), useId(), useId()];
  // The fixed examples plus every file or directory reachable right now, so any mount layout can
  // be explored.
  const lookups = useMemo(() => lookupMenu(step.state), [step.state]);
  const cds = useMemo(() => cdMenu(step.state), [step.state]);
  // after an umount a chosen path may no longer be listed: fall back to what the menu shows
  const activePath = lookups.includes(path) ? path : lookups[0]!;
  const activeCd = cds.includes(cdPath) ? cdPath : cds[0]!;

  const sel = (
    id: string,
    label: string,
    value: string,
    opts: readonly string[],
    on: (v: string) => void,
  ) => (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs text-muted">
        {label}
      </label>
      <select id={id} className="input w-36" value={value} onChange={(e) => on(e.target.value)}>
        {opts.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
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
        {sel(ids[0]!, t('ctl.dev'), dev, DEVS, (v) => setDev(v as Dev))}
        {sel(ids[1]!, t('ctl.at'), at, POINTS, (v) => setAt(v as typeof at))}
        <button
          type="button"
          className="btn btn-primary"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'mount', dev, at })}
        >
          {t('ctl.mount')}
        </button>
        <button
          type="button"
          className="btn"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'umount', dev })}
        >
          {t('ctl.umount')}
        </button>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        {sel(ids[2]!, t('ctl.statPath'), activePath, lookups, setPath)}
        <button
          type="button"
          className="btn"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'lookup', path: activePath })}
        >
          {t('ctl.lookup')}
        </button>
        {sel(ids[3]!, t('ctl.cdPath'), activeCd, cds, setCdPath)}
        <button
          type="button"
          className="btn"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'cd', path: activeCd })}
        >
          {t('ctl.cd')}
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
          content: <CodePanel code={code} active={step.marks} title="mountdemo.c" />,
        },
      ]}
    />
  );
}
