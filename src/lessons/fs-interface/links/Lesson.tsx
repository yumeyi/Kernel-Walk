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
import { LIMITS, simulate, type Action } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const WITH_SRC = ['ln', 'lns', 'cp', 'write', 'cat', 'mv', 'rm'] as const;
const COMPARE = ['is', 'target', 'cross', 'dir', 'rename'] as const;

export default function LinksLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const log = useActionLog(PRESETS, LIMITS.maxActions, simulate);
  const { step } = log;
  // Branching from an earlier step is still allowed when the log is full.
  const full = !log.canDispatch;
  const entries = step.state.entries;
  const [sel, setSel] = useState('');
  const src = entries.find((e) => e.name === sel)?.name ?? entries[0]?.name ?? '';
  const selId = useId();

  const stage = (
    <div className="flex flex-col gap-3">
      <PresetStrip
        label={tg('panel.presets')}
        items={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
        active={log.activePreset}
        onSelect={log.loadPreset}
      />
      <div className="flex flex-wrap items-end gap-2">
        <button
          type="button"
          className="btn btn-primary"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'create' })}
        >
          {t('act.create')}
        </button>
        <div className="flex flex-col gap-1">
          <label htmlFor={selId} className="text-xs text-muted">
            {t('act.src')}
          </label>
          <select
            id={selId}
            className="input w-20"
            value={src}
            disabled={entries.length === 0}
            onChange={(e) => setSel(e.target.value)}
          >
            {entries.map((e) => (
              <option key={e.name} value={e.name}>
                {e.name}
              </option>
            ))}
          </select>
        </div>
        {WITH_SRC.map((k) => (
          <button
            key={k}
            type="button"
            className="btn"
            disabled={full || !src}
            onClick={() => log.dispatch({ kind: k, src } as Action)}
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
      <Stage state={step.state} prev={prevState(log.trace, log.player.index)} t={t} />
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
          content: <CodePanel code={code} active={step.marks} title="linkdemo.c" />,
        },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="text-left text-muted">
                  <th className="py-1 pr-2 font-medium">{t('cmp.aspect')}</th>
                  <th className="py-1 pr-2 font-medium">{t('cmp.hard')}</th>
                  <th className="py-1 font-medium">{t('cmp.sym')}</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map((k) => (
                  <tr key={k} className="border-t border-border/60 align-top">
                    <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                      {t(`cmp.${k}` as StringKey)}
                    </th>
                    <td className="py-1.5 pr-2">{t(`cmp.${k}.h` as StringKey)}</td>
                    <td className="py-1.5">{t(`cmp.${k}.s` as StringKey)}</td>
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
