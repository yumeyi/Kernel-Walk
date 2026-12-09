import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { prevState } from '@/components/delta';
import { NumberSlider } from '@/components/NumberSlider';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { MODES, maxCrash, simulate, type Mode } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
const COMPARE = ['time', 'guarantee', 'data', 'cost'] as const;

export default function JournalingLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [presetId, setPresetId] = useState<string>(urlPreset);
  const init = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  const [mode, setMode] = useState<Mode>(init.mode);
  // null = "no crash". A real crash point is kept as the user picked it: a mode with fewer steps
  // shows its last crash point, and switching back restores the number (Fix16 L-U23-04).
  const noCrash = (m: Mode, c: number) => (c >= maxCrash(m) ? null : c);
  const [crash, setCrash] = useState<number | null>(noCrash(init.mode, init.crash));
  const crashAt = crash === null ? maxCrash(mode) : Math.min(crash, maxCrash(mode) - 1);
  const trace = useMemo(() => simulate(mode, crashAt), [mode, crashAt]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;
  const custom = () => {
    setPresetId('');
    setUrlPreset(null);
  };

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('mode.label')}
        value={mode}
        onChange={(m) => {
          custom();
          // "no crash" stays "no crash", and a crash stays a crash, in the other mode
          setMode(m as Mode);
        }}
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
      />
      <NumberSlider
        label={t('in.crash')}
        value={crashAt}
        min={0}
        max={maxCrash(mode)}
        integer
        hint={t('in.crashHint')}
        onChange={(v) => {
          custom();
          setCrash(noCrash(mode, v));
        }}
      />
      <Stage state={step.state} prev={prevState(trace, player.index)} t={t} />
    </div>
  );

  return (
    <Workbench
      stage={stage}
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="journal.c" />,
        },
        {
          id: 'presets',
          label: t('preset.label'),
          content: (
            <div className="flex flex-col gap-2">
              {PRESETS.map((p) => {
                const on = presetId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    className={`btn justify-start text-left ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                    onClick={() => {
                      setPresetId(p.id);
                      setUrlPreset(p.id);
                      setMode(p.mode);
                      setCrash(noCrash(p.mode, p.crash));
                    }}
                  >
                    {tl(p.label)}
                  </button>
                );
              })}
            </div>
          ),
        },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="text-left text-muted">
                  <th className="py-1 pr-2 font-medium">{t('cmp.aspect')}</th>
                  <th className="py-1 pr-2 font-medium">{t('cmp.fsck')}</th>
                  <th className="py-1 font-medium">{t('cmp.journal')}</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map((k) => (
                  <tr key={k} className="border-t border-border/60 align-top">
                    <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                      {t(`cmp.${k}` as StringKey)}
                    </th>
                    <td className="py-1.5 pr-2">{t(`cmp.${k}.f` as StringKey)}</td>
                    <td className="py-1.5">{t(`cmp.${k}.j` as StringKey)}</td>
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
