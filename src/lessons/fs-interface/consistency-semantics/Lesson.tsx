import { useCallback, useState } from 'react';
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
import { LIMITS, MODES, simulate, USERS, type Action, type Mode } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const KINDS = ['open', 'read', 'write', 'close'] as const;
const COMPARE = ['visible', 'conflict', 'cost'] as const;

export default function ConsistencySemanticsLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [mode, setMode] = useLessonParam<Mode>('mode', 'unix', MODES);
  const sim = useCallback((a: readonly Action[]) => simulate(a, mode), [mode]);
  const log = useActionLog(PRESETS, LIMITS.maxActions, sim, {
    // the blank preset keeps the mode the user picked, so it fits every mode (Fix16 L-U20-01)
    fits: (id) => id === 'empty' || PRESETS.some((p) => p.id === id && p.mode === mode),
  });
  usePresetUrlFill((id, has) => {
    const p = PRESETS.find((x) => x.id === id);
    if (p && p.id !== 'empty' && !has('mode')) setMode(p.mode);
  });
  const { step } = log;
  // Branching from an earlier step is still allowed when the log is full.
  const full = !log.canDispatch;
  const [user, setUser] = useState<(typeof USERS)[number]>('A');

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
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
      />
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label={t('user.group')} className="flex gap-1">
          {USERS.map((u) => (
            <button
              key={u}
              type="button"
              aria-pressed={user === u}
              className={`btn ${user === u ? 'border-accent bg-accent/10 text-accent' : ''}`}
              onClick={() => setUser(u)}
            >
              {t('user.title', { u })}
            </button>
          ))}
        </div>
        {KINDS.map((k) => (
          <button
            key={k}
            type="button"
            className={k === 'open' ? 'btn btn-primary' : 'btn'}
            disabled={full}
            onClick={() => log.dispatch({ kind: k, user })}
          >
            {t(`act.${k}` as StringKey)}
          </button>
        ))}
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
          content: <CodePanel code={code} active={step.marks} title="sharedfile.c" />,
        },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="text-left text-muted">
                    <th className="py-1 pr-2 font-medium">{t('cmp.aspect')}</th>
                    {MODES.map((m) => (
                      <th key={m} className="py-1 pr-2 font-medium">
                        {t(`cmp.${m}` as StringKey)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COMPARE.map((k) => (
                    <tr key={k} className="border-t border-border/60 align-top">
                      <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                        {t(`cmp.${k}` as StringKey)}
                      </th>
                      {MODES.map((m) => (
                        <td key={m} className="py-1.5 pr-2">
                          {t(`cmp.${k}.${m}` as StringKey)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ),
        },
      ]}
    />
  );
}
