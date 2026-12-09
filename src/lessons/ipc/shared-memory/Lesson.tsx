import { useCallback, useMemo } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { NumberSlider } from '@/components/NumberSlider';
import { Player } from '@/components/Player';
import { PresetStrip } from '@/components/PresetStrip';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useActionLog } from '@/components/useActionLog';
import { useLessonParam } from '@/components/useLessonParam';
import { usePresetUrlFill } from '@/components/usePresetUrlFill';
import { Workbench } from '@/components/Workbench';
import { codeFor } from './code';
import { LIMITS, MODES, normalizeSize, simulate, type Action, type Mode } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const SIZES = ['3', '4', '5', '6', '7', '8', '9', '10'];

export default function SharedMemoryLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [mode, setMode] = useLessonParam<Mode>('mode', 'inout', MODES);
  const [sizeStr, setSizeStr] = useLessonParam('size', '5', SIZES);
  const size = normalizeSize(Number(sizeStr));
  // the program's #define B follows the slider
  const shownCode = useMemo(() => codeFor(size), [size]);
  const sim = useCallback((a: readonly Action[]) => simulate(a, mode, size), [mode, size]);
  const log = useActionLog(PRESETS, LIMITS.maxActions, sim, {
    fits: (id) => PRESETS.some((p) => p.id === id && p.mode === mode && p.size === size),
  });
  usePresetUrlFill((id, has) => {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    if (!has('mode')) setMode(p.mode);
    if (!has('size')) setSizeStr(String(p.size));
  });
  const { step } = log;
  // Branching from an earlier step is still allowed when the log is full.
  const full = !log.canDispatch;

  const stage = (
    <div className="flex flex-col gap-3">
      <PresetStrip
        label={tg('panel.presets')}
        items={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
        active={log.activePreset}
        onSelect={(id) => {
          const p = PRESETS.find((x) => x.id === id);
          if (p) {
            setMode(p.mode);
            setSizeStr(String(p.size));
          }
          log.loadPreset(id);
        }}
      />
      <ScenarioTabs
        label={t('mode.label')}
        value={mode}
        ignoreActive
        onChange={(m) => {
          // a default picked by hand is written too: ?preset= stays and would fill in its own value
          setMode(m as Mode, { explicit: true });
          log.detach();
        }}
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
      />
      <NumberSlider
        label={t('size.label')}
        value={size}
        min={LIMITS.minSize}
        max={LIMITS.maxSize}
        integer
        onChange={(v) => {
          setSizeStr(String(v), { explicit: true });
          log.detach();
        }}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-primary"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'produce' })}
        >
          {t('act.produce')}
        </button>
        <button
          type="button"
          className="btn"
          disabled={full}
          onClick={() => log.dispatch({ kind: 'consume' })}
        >
          {t('act.consume')}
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
          content: <CodePanel code={shownCode} active={step.marks} title="shmring.c" />,
        },
        {
          id: 'posix',
          label: t('panel.posix'),
          content: (
            <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-5 text-sm">
              {([1, 2, 3, 4, 5, 6] as const).map((i) => (
                <li key={i}>{t(`posix.${i}` as StringKey)}</li>
              ))}
            </ol>
          ),
        },
      ]}
    />
  );
}
