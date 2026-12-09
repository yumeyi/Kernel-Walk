import { useMemo } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { NumberSlider } from '@/components/NumberSlider';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { codeFor } from './code';
import { LIMITS, MODES, finishTime, normalizeQuantum, simulate, type Mode } from './engine';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const Q_VALUES = Array.from({ length: LIMITS.maxQuantum }, (_, i) => String(i + 1));

export default function TimerProtectionLesson() {
  const { t: tg } = useI18n();
  const t = useLessonStrings(strings);
  const [mode, setMode] = useLessonParam<Mode>('mode', 'none', MODES);
  // The time slice is a URL parameter so a reload or a shared link keeps it.
  const [qParam, setQParam] = useLessonParam('q', '2', Q_VALUES);
  const q = Number(qParam);
  const setQ = (v: number) => setQParam(String(normalizeQuantum(v)));
  const quantum = normalizeQuantum(q);
  const trace = useMemo(() => simulate(mode, quantum), [mode, quantum]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;
  const outcome = useMemo(() => MODES.map((m) => ({ m, tr: simulate(m, quantum) })), [quantum]);

  return (
    <Workbench
      stage={
        <div className="flex flex-col gap-3">
          <ScenarioTabs
            label={t('mode.label')}
            value={mode}
            onChange={(m) => setMode(m as Mode)}
            scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
          />
          <Stage state={step.state} t={t} />
        </div>
      }
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={codeFor(quantum)} active={step.marks} title="timer.c" />,
        },
        {
          id: 'inputs',
          label: tg('panel.inputs'),
          content: (
            <NumberSlider
              label={t('in.quantum')}
              value={quantum}
              min={1}
              max={LIMITS.maxQuantum}
              integer
              onChange={setQ}
            />
          ),
        },
        {
          id: 'outcome',
          label: t('panel.compare'),
          content: (
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="text-left text-muted">
                  <th className="py-1 pr-2 font-medium">{t('mode.label')}</th>
                  <th className="py-1 pr-2 font-medium">B — {t('stat.finish')}</th>
                  <th className="py-1 font-medium">C — {t('stat.finish')}</th>
                </tr>
              </thead>
              <tbody>
                {outcome.map(({ m, tr }) => (
                  <tr key={m} className="border-t border-border/60">
                    <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                      {t(`mode.${m}` as StringKey)}
                    </th>
                    <td className="py-1.5 pr-2 tabular-nums">
                      {finishTime(tr, 1) ?? t('stat.never')}
                    </td>
                    <td className="py-1.5 tabular-nums">{finishTime(tr, 2) ?? t('stat.never')}</td>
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
