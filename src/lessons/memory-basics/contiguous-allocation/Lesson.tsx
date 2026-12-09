import { useCallback, useId, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { prevState } from '@/components/delta';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberInput } from '@/components/NumberInput';
import { Player, type PlayerMarker } from '@/components/Player';
import { PredictPanel } from '@/components/PredictPanel';
import { PresetStrip } from '@/components/PresetStrip';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useActionLog } from '@/components/useActionLog';
import { useCompareParam } from '@/components/useCompareParam';
import { useLessonParam } from '@/components/useLessonParam';
import { usePredict, type PredictQuestion } from '@/components/usePredict';
import { Workbench } from '@/components/Workbench';
import { codeFor } from './code';
import {
  comparePolicies,
  holes,
  initialState,
  LIMITS,
  metricsOf,
  nextProcessId,
  usedProcessIds,
  normalizeGranularity,
  POLICIES,
  roundedNeed,
  simulate,
  type Action,
  type MemInput,
  type Policy,
} from './engine';
import { PRESETS } from './presets';
import { HoleList, MemoryMap } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
const UNITS = LIMITS.granularities.map(String);
const PRESET_LOGS = PRESETS.map((p) => ({ id: p.id, actions: p.input.actions }));

type MemBase = Omit<MemInput, 'actions'>;
const baseOf = ({ actions: _actions, ...rest }: MemInput): MemBase => structuredClone(rest);

export default function ContiguousAllocationLesson() {
  const { t: tg, tl, withColon } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [urlPolicy, setUrlPolicy] = useLessonParam<'' | Policy>('policy', '', ['', ...POLICIES]);
  // Everything but the action log, which `useActionLog` owns.
  // The allocation unit is a URL parameter too; changing it keeps the preset's actions, which then
  // light only with the preset's own unit.
  const [urlUnit, setUrlUnit] = useLessonParam('unit', '', ['', ...UNITS]);
  const [base, setBase] = useState<MemBase>(() => {
    const start = baseOf((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input);
    return {
      ...start,
      policy: urlPolicy || start.policy,
      granularity: urlUnit ? Number(urlUnit) : start.granularity,
    };
  });
  const [size, setSize] = useState(40);
  const [freeId, setFreeId] = useState('');
  const [panel, setPanel] = useState('code');
  const sizeId = useId();
  const freeSelectId = useId();
  const vsId = useId();

  const sim = useCallback(
    (actions: readonly Action[]) => simulate({ ...base, actions: [...actions] }),
    [base],
  );
  const log = useActionLog(PRESET_LOGS, LIMITS.maxActions, sim, {
    fits: (id) => PRESETS.some((p) => p.id === id && p.input.granularity === base.granularity),
  });
  const { player, step } = log;
  const [predictOn, setPredictOn] = useState(false);
  const gran = normalizeGranularity(base.granularity);
  const questionFor = useCallback(
    (i: number): PredictQuestion | null => {
      if (i < 1) return null;
      const act = log.actions[i - 1];
      if (!act || act.kind !== 'alloc') return null;
      const before = log.trace[i - 1]?.state;
      const after = log.trace[i]?.state;
      if (!before || !after) return null;
      if (before.segments.some((s) => s.owner === act.id)) return null;
      const hs = holes(before.segments);
      if (hs.length < 2 && after.failed === 'none') return null;
      const need = roundedNeed(act.size, gran, before.total);
      return {
        // next fit depends on where the last allocation ended: give the learner that address
        prompt: t(base.policy === 'next' ? 'predict.qNext' : 'predict.q', {
          id: act.id,
          need,
          policy: t(`policy.${base.policy}` as StringKey),
          from: before.pointer,
        }),
        options: [
          ...hs.map((h) => ({
            id: String(h.start),
            label: t('predict.hole', { at: h.start, size: h.size }),
          })),
          { id: 'fail', label: t('predict.fail') },
        ],
        answer: after.failed === 'none' ? String(after.touched) : 'fail',
      };
    },
    [log.actions, log.trace, gran, base.policy, t],
  );
  const predict = usePredict(player, predictOn, questionFor, log.trace);
  const markers = useMemo(
    () =>
      log.trace.flatMap((s, index): PlayerMarker[] => {
        if (s.state.failed === 'fragmented' || s.state.failed === 'full') {
          return [{ index, tone: 'err', label: t('mark.fail') }];
        }
        // only a compaction that moved something (Fix16 S-U13-01): no-op compactions light nothing
        if (s.narration.key === 'n.compact') {
          return [{ index, tone: 'accent', label: t('ctl.compact') }];
        }
        return [];
      }),
    [log.trace, t],
  );
  const input = useMemo<MemInput>(() => ({ ...base, actions: log.actions }), [base, log.actions]);
  const [vs, setVs] = useCompareParam<Policy>(POLICIES, input.policy);
  const vsTrace = useMemo(
    () => (vs ? simulate({ ...base, policy: vs, actions: [...log.actions] }) : null),
    [base, log.actions, vs],
  );
  const vsState = vsTrace ? vsTrace[Math.min(player.index, vsTrace.length - 1)]!.state : null;
  const vsMetrics = useMemo(() => (vsState ? metricsOf(vsState) : null), [vsState]);
  const state = step.state;
  const m = metricsOf(state);
  const full = !log.canDispatch;
  const owners = state.segments.filter((s) => s.owner?.startsWith('P')).map((s) => s.owner!);
  const comparison = useMemo(
    () => (panel === 'compare' ? comparePolicies(input) : []),
    [panel, input],
  );

  const append = (action: Action) => log.dispatch(action);
  // Names already used on this branch stay taken after a free (P1 freed, the next one is not P1).
  const newId = useMemo(
    () =>
      nextProcessId(
        state,
        usedProcessIds(log.trace.slice(0, player.index + 1).map((s) => s.state)),
      ),
    [state, log.trace, player.index],
  );
  const selectedFree = owners.includes(freeId) ? freeId : (owners[0] ?? '');

  return (
    <Workbench
      onPanelChange={setPanel}
      stage={
        <div className="flex flex-col gap-3">
          <PresetStrip
            label={tg('panel.presets')}
            items={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
            active={log.activePreset}
            onSelect={(id) => {
              const p = PRESETS.find((x) => x.id === id);
              if (p) {
                setUrlPolicy(null);
                setUrlUnit(null);
                setBase(baseOf(p.input));
                // keep the request size within the new memory, so switching back does not revive it
                setSize((v) => Math.min(v, initialState(p.input).total));
                log.loadPreset(p.id);
              }
            }}
          />
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <ScenarioTabs
              label={t('policy.label')}
              value={input.policy}
              onChange={(p) => {
                setUrlPolicy(p as Policy);
                setBase({ ...base, policy: p as Policy });
              }}
              scenarios={POLICIES.map((p) => ({ id: p, label: t(`policy.${p}` as StringKey) }))}
            />
            <ScenarioTabs
              label={t('gran.label')}
              value={String(input.granularity)}
              onChange={(g) => {
                log.detach();
                setUrlUnit(g);
                setBase({ ...base, granularity: Number(g) });
              }}
              scenarios={LIMITS.granularities.map((g) => ({ id: String(g), label: String(g) }))}
            />
          </div>
          <MemoryMap state={state} pointer={input.policy === 'next'} t={t} />
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label htmlFor={vsId} className="text-muted">
              {tg('vs.label')}
            </label>
            <select
              id={vsId}
              className="input w-auto py-0.5"
              value={vs}
              onChange={(e) => setVs((e.target.value as Policy) || null)}
            >
              <option value="">{tg('vs.none')}</option>
              {POLICIES.filter((p) => p !== input.policy).map((p) => (
                <option key={p} value={p}>
                  {t(`policy.${p}` as StringKey)}
                </option>
              ))}
            </select>
          </div>
          {vs && vsState && vsMetrics && (
            <section
              aria-label={tg('vs.label')}
              className="rounded-lg border border-dashed border-border p-2"
            >
              <p className="label m-0 mb-1">
                {t(`policy.${vs}` as StringKey)} · {withColon(t('m.free'))}
                {vsMetrics.free} {t('m.unit')} · {withColon(t('m.largest'))}
                {vsMetrics.largestHole} {t('m.unit')} · {withColon(t('m.failures'))}
                {vsState.failures}
              </p>
              <MemoryMap state={vsState} pointer={vs === 'next'} t={t} />
            </section>
          )}
          <HoleList state={state} prev={prevState(log.trace, log.player.index)} t={t} />
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex flex-col gap-1">
              <label htmlFor={sizeId} className="text-xs text-muted">
                {t('ctl.size')}
              </label>
              <NumberInput
                id={sizeId}
                className="input w-20 font-mono"
                value={Math.min(size, state.total)}
                min={1}
                max={state.total}
                onChange={(v) => setSize(Math.min(v, state.total))}
              />
            </div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={full}
              onClick={() =>
                append({ kind: 'alloc', id: newId, size: Math.min(size, state.total) })
              }
            >
              {t('ctl.alloc', { id: newId })}
            </button>
            <div className="flex flex-col gap-1">
              <label htmlFor={freeSelectId} className="text-xs text-muted">
                {t('ctl.freeWhich')}
              </label>
              <select
                id={freeSelectId}
                className="input w-24"
                value={selectedFree}
                onChange={(e) => setFreeId(e.target.value)}
              >
                {owners.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="btn"
              disabled={full || owners.length === 0}
              onClick={() => append({ kind: 'free', id: selectedFree })}
            >
              {t('ctl.free')}
            </button>
            <button
              type="button"
              className="btn"
              disabled={full}
              onClick={() => append({ kind: 'compact' })}
            >
              {t('ctl.compact')}
            </button>
            <button
              type="button"
              className="btn"
              disabled={log.player.index === 0}
              onClick={log.undo}
            >
              {t('ctl.undo')}
            </button>
            <button
              type="button"
              className="btn"
              disabled={input.actions.length === 0}
              onClick={log.clear}
            >
              {t('ctl.clear')}
            </button>
          </div>
          <MetricGrid>
            <Metric label={t('m.free')} value={`${m.free} ${t('m.unit')}`} />
            <Metric label={t('m.largest')} value={`${m.largestHole} ${t('m.unit')}`} />
            <Metric label={t('m.external')} value={`${m.externalFragmentation} ${t('m.unit')}`} />
            <Metric label={t('m.internal')} value={`${m.internalFragmentation} ${t('m.unit')}`} />
            <Metric label={t('m.failures')} value={state.failures} />
            <Metric
              label={t('m.ratio')}
              value={m.blocks === 0 ? '—' : (m.holes / m.blocks).toFixed(2)}
              hint={t('fifty')}
            />
          </MetricGrid>
        </div>
      }
      controls={<Player player={predict.controls} markers={markers} />}
      notice={
        <>
          <ActionLogNotice log={log} limit={LIMITS.maxActions} />
          <PredictPanel predict={predict} enabled={predictOn} onToggle={setPredictOn} />
        </>
      }
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={codeFor()} active={step.marks} title="alloc.c" />,
        },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <div className="flex flex-col gap-2">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="py-1 pr-2 font-medium">{t('cmp.policy')}</th>
                    <th className="py-1 pr-2 text-right font-medium">{t('cmp.failures')}</th>
                    <th className="py-1 pr-2 text-right font-medium">{t('cmp.largest')}</th>
                    <th className="py-1 text-right font-medium">{t('cmp.holes')}</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.map((c) => (
                    <tr
                      key={c.policy}
                      className={`border-t border-border/60 ${c.policy === input.policy ? 'bg-accent/10 font-semibold' : ''}`}
                    >
                      <th scope="row" className="py-1 pr-2 text-left font-medium">
                        {t(`policy.${c.policy}` as StringKey)}
                      </th>
                      <td className="py-1 pr-2 text-right tabular-nums">{c.failures}</td>
                      <td className="py-1 pr-2 text-right tabular-nums">{c.metrics.largestHole}</td>
                      <td className="py-1 text-right tabular-nums">{c.metrics.holes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="m-0 text-xs text-muted">{t('cmp.note')}</p>
            </div>
          ),
        },
      ]}
    />
  );
}
