import { useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { prevState } from '@/components/delta';
import { Player } from '@/components/Player';
import { PresetStrip } from '@/components/PresetStrip';
import { useActionLog } from '@/components/useActionLog';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { EVENTS, LIMITS, PROCS, TRANSITIONS, simulate } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

export default function ProcessStatesLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const log = useActionLog(PRESETS, LIMITS.maxActions, simulate);
  const { step } = log;
  // Branching from an earlier step is still allowed when the log is full.
  const full = !log.canDispatch;
  const [proc, setProc] = useState(0);

  const stage = (
    <div className="flex flex-col gap-3">
      <PresetStrip
        label={tg('panel.presets')}
        items={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
        active={log.activePreset}
        onSelect={log.loadPreset}
      />
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label={t('in.proc')} className="flex gap-1">
          {PROCS.map((p, i) => (
            <button
              key={p}
              type="button"
              aria-pressed={proc === i}
              className={`btn ${proc === i ? 'border-accent bg-accent/10 text-accent' : ''}`}
              onClick={() => setProc(i)}
            >
              {p}
            </button>
          ))}
        </div>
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
      <div role="group" aria-label={t('in.event')} className="flex flex-wrap gap-1.5">
        {EVENTS.map((e) => (
          <button
            key={e}
            type="button"
            className="btn text-xs"
            disabled={full}
            onClick={() => log.dispatch({ event: e, proc })}
          >
            {t(`event.${e}` as StringKey)}
          </button>
        ))}
      </div>
      {full && <p className="m-0 text-xs text-warn">{t('act.limit', { n: LIMITS.maxActions })}</p>}
      <Stage
        state={step.state}
        prev={prevState(log.trace, log.player.index)}
        selected={proc}
        t={t}
      />
    </div>
  );

  return (
    <Workbench
      stage={stage}
      controls={<Player player={log.player} />}
      notice={<ActionLogNotice log={log} />}
      narration={t(step.narration.key, {
        ...step.narration.params,
        from: t(`state.${step.narration.params?.from ?? 'new'}` as StringKey),
        to: t(`state.${step.narration.params?.to ?? 'new'}` as StringKey),
      })}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="pstate.c" />,
        },
        {
          id: 'table',
          label: t('panel.table'),
          content: (
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="text-left text-muted">
                  <th className="py-1 pr-2 font-medium">{t('tbl.event')}</th>
                  <th className="py-1 pr-2 font-medium">{t('tbl.from')}</th>
                  <th className="py-1 font-medium">{t('tbl.to')}</th>
                </tr>
              </thead>
              <tbody>
                {EVENTS.flatMap((e) =>
                  Object.entries(TRANSITIONS[e]).map(([from, to]) => (
                    <tr key={`${e}-${from}`} className="border-t border-border/60">
                      <td className="py-1.5 pr-2 font-semibold">{t(`event.${e}` as StringKey)}</td>
                      <td className="py-1.5 pr-2">{t(`state.${from}` as StringKey)}</td>
                      <td className="py-1.5">{t(`state.${to}` as StringKey)}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          ),
        },
      ]}
    />
  );
}
