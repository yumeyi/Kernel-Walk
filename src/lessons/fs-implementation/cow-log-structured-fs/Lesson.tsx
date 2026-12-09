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
import { FILE_BLOCKS, LEAVES, LIMITS, MODES, simulate, type Action, type Mode } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const COMPARE = ['consistency', 'reclaim', 'snap', 'cost'] as const;

export default function CowLogStructuredLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [mode, setMode] = useLessonParam<Mode>('mode', 'cow', MODES);
  const sim = useCallback((a: readonly Action[]) => simulate(a, mode), [mode]);
  const log = useActionLog(PRESETS, LIMITS.maxActions, sim, {
    // a preset is shown as active only under its own design (Fix16 L-U23-05)
    fits: (id) => PRESETS.find((p) => p.id === id)?.mode === mode,
  });
  usePresetUrlFill((id, has) => {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    if (!has('mode')) setMode(p.mode);
    // A hand-edited link with a preset of the other design: its actions name blocks this design
    // does not have, so open empty on the URL's design, as a mode switch does (Fix16 L-U23-05).
    else if (p.mode !== mode) log.clear();
  });
  const { step } = log;
  // Branching from an earlier step is still allowed when the log is full.
  const full = !log.canDispatch;
  const [cowTarget, setCowTarget] = useState<string>(LEAVES[0]);
  const [lfsTarget, setLfsTarget] = useState<string>(FILE_BLOCKS[0]);
  const [snap, setSnap] = useState(1);
  const ids = [useId(), useId()];
  const state = step.state;
  const snaps = state.mode === 'cow' ? state.snapshots : [];
  const snapSel = snaps.find((s) => s.n === snap)?.n ?? snaps[0]?.n ?? 0;

  const stage = (
    <div className="flex flex-col gap-3">
      <PresetStrip
        label={tg('panel.presets')}
        items={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
        active={log.activePreset}
        onSelect={(id) => {
          const p = PRESETS.find((x) => x.id === id);
          if (p) setMode(p.mode);
          log.loadPreset(id);
        }}
      />
      <ScenarioTabs
        label={t('mode.label')}
        value={mode}
        onChange={(m) => {
          setMode(m as Mode);
          // the other design's writes name blocks this one does not have: start empty
          log.clear();
        }}
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
      />
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1">
          <label htmlFor={ids[0]} className="text-xs text-muted">
            {t('act.target')}
          </label>
          <select
            id={ids[0]}
            className="input w-24"
            value={mode === 'cow' ? cowTarget : lfsTarget}
            onChange={(e) =>
              mode === 'cow' ? setCowTarget(e.target.value) : setLfsTarget(e.target.value)
            }
          >
            {(mode === 'cow' ? LEAVES : FILE_BLOCKS).map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={full}
          onClick={() =>
            log.dispatch({ kind: 'write', target: mode === 'cow' ? cowTarget : lfsTarget })
          }
        >
          {t('act.write')}
        </button>
        {mode === 'cow' ? (
          <>
            <button
              type="button"
              className="btn"
              disabled={full}
              onClick={() => log.dispatch({ kind: 'snapshot' })}
            >
              {t('act.snapshot')}
            </button>
            <div className="flex flex-col gap-1">
              <label htmlFor={ids[1]} className="text-xs text-muted">
                {t('act.snap')}
              </label>
              <select
                id={ids[1]}
                className="input w-20"
                value={snapSel}
                disabled={snaps.length === 0}
                onChange={(e) => setSnap(Number(e.target.value))}
              >
                {snaps.map((s) => (
                  <option key={s.n} value={s.n}>
                    {s.n}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="btn"
              disabled={full || snaps.length === 0}
              onClick={() => log.dispatch({ kind: 'drop', snap: snapSel })}
            >
              {t('act.drop')}
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn"
            disabled={full}
            onClick={() => log.dispatch({ kind: 'clean' })}
          >
            {t('act.clean')}
          </button>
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
      <Stage state={state} t={t} />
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
          content: <CodePanel code={code} active={step.marks} title="cowlfs.c" />,
        },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="text-left text-muted">
                  <th className="py-1 pr-2 font-medium">{t('cmp.aspect')}</th>
                  <th className="py-1 pr-2 font-medium">{t('cmp.cow')}</th>
                  <th className="py-1 font-medium">{t('cmp.lfs')}</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map((k) => (
                  <tr key={k} className="border-t border-border/60 align-top">
                    <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                      {t(`cmp.${k}` as StringKey)}
                    </th>
                    <td className="py-1.5 pr-2">{t(`cmp.${k}.cow` as StringKey)}</td>
                    <td className="py-1.5">{t(`cmp.${k}.lfs` as StringKey)}</td>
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
