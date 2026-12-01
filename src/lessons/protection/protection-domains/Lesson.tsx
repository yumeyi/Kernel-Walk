import type { Params as I18nParams } from '@/i18n/locales';
import { useId, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { PresetStrip } from '@/components/PresetStrip';
import { useActionLog } from '@/components/useActionLog';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import {
  FILES,
  GATES,
  LIMITS,
  PROGS,
  TARGETS,
  simulate,
  type FileName,
  type Gate,
  type Prog,
  type Target,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

type Params = I18nParams | undefined;

/** The engine reports internal ids; show them as localized words (program and file names stay as they are). */
function localizeParams(
  t: (key: StringKey, params?: I18nParams) => string,
  key: StringKey,
  params: Params,
): Params {
  if (!params) return params;
  const out = { ...params };
  if (typeof out.target === 'string') out.target = t(`target.${out.target}` as StringKey);
  if (typeof out.gate === 'string') out.gate = t(`gate.${out.gate}` as StringKey);
  if (key === 'step.retGate' && typeof out.name === 'string')
    out.name = t(`gate.${out.name}` as StringKey);
  return out;
}

export default function ProtectionDomainsLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const log = useActionLog(PRESETS, LIMITS.maxActions, simulate);
  const { step } = log;
  // Branching from an earlier step is still allowed when the log is full.
  const full = !log.canDispatch;
  const [target, setTarget] = useState<Target>('kmem');
  const [gate, setGate] = useState<Gate>('syscall');
  const [prog, setProg] = useState<Prog>('passwd');
  const [file, setFile] = useState<FileName>('shadow');
  const targetId = useId();
  const gateId = useId();
  const progId = useId();
  const fileId = useId();

  const pick = <V extends string>(
    id: string,
    label: StringKey,
    value: V,
    set: (v: V) => void,
    options: readonly V[],
    optLabel: (v: V) => string,
  ) => (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs text-muted">
        {t(label)}
      </label>
      <select
        id={id}
        className="input w-44"
        value={value}
        onChange={(e) => set(e.target.value as V)}
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {optLabel(o)}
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
      <div className="flex flex-wrap items-end gap-3">
        {pick(targetId, 'act.target', target, setTarget, TARGETS, (o) =>
          t(`ring.${o}` as StringKey),
        )}
        <button
          type="button"
          className="btn btn-primary"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'touch', target })}
        >
          {t('act.touch')}
        </button>
        {pick(gateId, 'act.gate', gate, setGate, GATES, (o) => t(`name.${o}` as StringKey))}
        <button
          type="button"
          className="btn"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'call', gate })}
        >
          {t('act.call')}
        </button>
        <button
          type="button"
          className="btn"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'jump', ring: 0 })}
        >
          {t('act.jump')}
        </button>
        <button
          type="button"
          className="btn"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'ret' })}
        >
          {t('act.ret')}
        </button>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        {pick(progId, 'act.prog', prog, setProg, PROGS, (o) => t(`name.${o}` as StringKey))}
        <button
          type="button"
          className="btn"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'exec', prog })}
        >
          {t('act.exec')}
        </button>
        {pick(fileId, 'act.file', file, setFile, FILES, (o) => t(`file.${o}` as StringKey))}
        <button
          type="button"
          className="btn"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'read', file })}
        >
          {t('act.read')}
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
      narration={t(
        step.narration.key,
        localizeParams(t, step.narration.key, step.narration.params),
      )}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="rings.txt" lang="plain" />,
        },
      ]}
    />
  );
}
