import { useMemo } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { PhaseRail } from '@/components/PhaseRail';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { railItems, usePhaseJump } from '@/components/usePhaseJump';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { CODE, FILE } from './code';
import { PHASES, SCENARIOS, TCP_CALLS, simulate, type CallTag, type ScenarioId } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/** One call in the call table: the call in code font, then its localized note. */
function CallCell({ call, tag, t }: { call: string; tag?: CallTag; t: T }) {
  if (!call) return <>—</>;
  // a full-width bracket (zh-TW) needs no space before it
  const note = tag ? t(`tbl.${tag}`) : '';
  return (
    <>
      <span className="font-mono">{call}</span>
      {note && (
        <span className="text-muted">
          {note.startsWith('（') ? '' : ' '}
          {note}
        </span>
      )}
    </>
  );
}

export default function SocketsLesson() {
  const { t: tg } = useI18n();
  const t = useLessonStrings(strings);
  const [scenario, setScenario] = useLessonParam<ScenarioId>('scenario', 'tcp', SCENARIOS);
  const trace = useMemo(() => simulate(scenario), [scenario]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;
  const { completed, jumpToPhase } = usePhaseJump(trace, player);
  const phaseItems = useMemo(
    () => railItems(PHASES, trace, (p) => t(`phase.${p}` as StringKey)),
    [trace, t],
  );

  return (
    <Workbench
      stage={
        <div className="flex flex-col gap-3">
          <ScenarioTabs
            label={t('scenario.label')}
            value={scenario}
            onChange={(s) => setScenario(s as ScenarioId)}
            scenarios={PRESETS.map((p) => ({
              id: p.id,
              label: t(`scenario.${p.id}` as StringKey),
            }))}
          />
          <PhaseRail
            label={t('phase.title')}
            items={phaseItems}
            active={step.state.phase}
            completed={completed}
            onSelect={jumpToPhase}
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
          content: <CodePanel code={CODE[scenario]} active={step.marks} title={FILE[scenario]} />,
        },
        {
          id: 'table',
          label: t('panel.table'),
          content: (
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="text-left text-muted">
                  <th className="py-1 pr-2 font-medium">{t('tbl.server')}</th>
                  <th className="py-1 font-medium">{t('tbl.client')}</th>
                </tr>
              </thead>
              <tbody>
                {TCP_CALLS.map((r, i) => (
                  <tr key={i} className="border-t border-border/60">
                    <td className="py-1.5 pr-2">
                      <CallCell call={r.server} tag={r.serverTag} t={t} />
                    </td>
                    <td className="py-1.5">
                      <CallCell call={r.client} tag={r.clientTag} t={t} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ),
        },
        {
          id: 'facts',
          label: t('panel.facts'),
          content: (
            <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-sm">
              {(['tcp', 'udp', 'addr', 'unix'] as const).map((k) => (
                <li key={k}>{t(`f.${k}` as StringKey)}</li>
              ))}
            </ul>
          ),
        },
      ]}
    />
  );
}
