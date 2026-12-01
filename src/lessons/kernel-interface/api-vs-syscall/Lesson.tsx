import { useMemo } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { InlineCode } from '@/components/InlineCode';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { FUNCS, cost, funcById, simulate } from './engine';
import { FUNC_LABELS, PRESETS } from './presets';
import { Stage } from './Stage';
import { strings } from './strings';

const IDS = FUNCS.map((f) => f.id);

export default function ApiVsSyscallLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [fn, setFn] = useLessonParam('fn', 'printf-tty', IDS);
  const trace = useMemo(() => simulate(fn), [fn]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;

  return (
    <Workbench
      stage={
        <div className="flex flex-col gap-3">
          <ScenarioTabs
            label={t('func.label')}
            value={fn}
            onChange={setFn}
            scenarios={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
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
          content: <CodePanel code={code} active={step.marks} title="apidemo.c" />,
        },
        {
          id: 'all',
          label: t('panel.all'),
          content: (
            <div className="flex flex-col gap-2">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="text-left text-muted">
                    <th className="py-1 pr-2 font-medium">{t('all.func')}</th>
                    <th className="py-1 pr-2 font-medium">{t('all.calls')}</th>
                    <th className="py-1 font-medium">{t('all.ns')}</th>
                  </tr>
                </thead>
                <tbody>
                  {FUNCS.map((f) => (
                    <tr
                      key={f.id}
                      className={`border-t border-border/60 ${f.id === fn ? 'bg-accent/10' : ''}`}
                    >
                      <th scope="row" className="py-1.5 pr-2 text-left font-normal">
                        {/* every variant can be stepped through, including those without a tab */}
                        <button
                          type="button"
                          className="text-left text-accent underline-offset-2 hover:underline"
                          aria-pressed={f.id === fn}
                          onClick={() => setFn(f.id)}
                        >
                          {FUNC_LABELS[f.id] ? tl(FUNC_LABELS[f.id]!) : f.id}
                        </button>
                      </th>
                      <td className="py-1.5 pr-2 font-mono">{funcById(f.id).syscalls.length}</td>
                      <td className="py-1.5 font-mono">
                        {cost(f)}
                        {/* the CPU time excludes the second the caller spends asleep */}
                        {f.id === 'sleep' && <span className="font-sans">{t('all.blocked')}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="m-0 text-xs text-muted">
                <InlineCode text={t('all.note')} />
              </p>
            </div>
          ),
        },
      ]}
    />
  );
}
