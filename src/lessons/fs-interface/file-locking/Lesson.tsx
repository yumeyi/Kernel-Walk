import { useCallback, useId, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { PresetStrip } from '@/components/PresetStrip';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useActionLog } from '@/components/useActionLog';
import { useLessonParam } from '@/components/useLessonParam';
import { usePresetUrlFill } from '@/components/usePresetUrlFill';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { LIMITS, PROCS, simulate, type Action, type Mode } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings } from './strings';

const MODES: readonly Mode[] = ['advisory', 'mandatory'];

export default function FileLockingLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [mode, setMode] = useLessonParam<Mode>('mode', 'advisory', MODES);
  const sim = useCallback((a: readonly Action[]) => simulate(a, mode), [mode]);
  const log = useActionLog(PRESETS, LIMITS.maxActions, sim, {
    // the blank preset keeps the mode the user picked, so it fits either mode (Fix16 L-U20-01)
    fits: (id) => id === 'empty' || PRESETS.some((p) => p.id === id && p.mode === mode),
  });
  usePresetUrlFill((id, has) => {
    const p = PRESETS.find((x) => x.id === id);
    if (p && p.id !== 'empty' && !has('mode')) setMode(p.mode);
  });
  const { step } = log;
  // Branching from an earlier step is still allowed when the log is full.
  const full = !log.canDispatch;
  const [proc, setProc] = useState(0);
  const procId = useId();

  const act = (kind: Action['kind'], lock?: 'shared' | 'exclusive') =>
    log.dispatch(kind === 'lock' ? { kind, proc, lock: lock! } : ({ kind, proc } as Action));

  const stage = (
    <div className="flex flex-col gap-3">
      <PresetStrip
        label={tg('panel.presets')}
        items={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
        active={log.activePreset}
        onSelect={(id) => {
          const p = PRESETS.find((x) => x.id === id);
          // the empty preset keeps the mode the user picked
          if (p && p.id !== 'empty') setMode(p.mode);
          log.loadPreset(id);
        }}
      />
      <ScenarioTabs
        label={t('mode.label')}
        value={mode}
        onChange={(m) => {
          // a mode picked by hand stays in the URL even when it is the default (Fix16 M-U04-01)
          setMode(m as Mode, { explicit: true });
          log.detach();
        }}
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}`) }))}
      />
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1">
          <label htmlFor={procId} className="text-xs text-muted">
            {t('act.proc')}
          </label>
          <select
            id={procId}
            className="input w-20"
            value={proc}
            onChange={(e) => setProc(Number(e.target.value))}
          >
            {PROCS.map((p, i) => (
              <option key={p} value={i}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={full}
          onClick={() => act('lock', 'shared')}
        >
          {t('act.shared')}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={full}
          onClick={() => act('lock', 'exclusive')}
        >
          {t('act.exclusive')}
        </button>
        <button type="button" className="btn" disabled={full} onClick={() => act('unlock')}>
          {t('act.unlock')}
        </button>
        <button type="button" className="btn" disabled={full} onClick={() => act('read')}>
          {t('act.read')}
        </button>
        <button type="button" className="btn" disabled={full} onClick={() => act('write')}>
          {t('act.write')}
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
          content: <CodePanel code={code} active={step.marks} title="lockdemo.c" />,
        },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="text-left text-muted">
                  <th className="py-1 pr-2 font-medium">{t('cmp.head')}</th>
                  <th className="py-1 pr-2 font-medium">{t('cmp.s')}</th>
                  <th className="py-1 font-medium">{t('cmp.x')}</th>
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ['cmp.none', 'cmp.grant', 'cmp.grant'],
                    ['cmp.s', 'cmp.grant', 'cmp.wait'],
                    ['cmp.x', 'cmp.wait', 'cmp.wait'],
                  ] as const
                ).map(([h, a, b]) => (
                  <tr key={h} className="border-t border-border/60">
                    <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                      {t(h)}
                    </th>
                    <td className="py-1.5 pr-2">{t(a)}</td>
                    <td className="py-1.5">{t(b)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ),
        },
      ]}
    />
  );
}
