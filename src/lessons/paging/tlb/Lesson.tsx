import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { prevState } from '@/components/delta';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberInput } from '@/components/NumberInput';
import { Player, type PlayerMarker } from '@/components/Player';
import { PredictPanel } from '@/components/PredictPanel';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { usePredict, type PredictQuestion } from '@/components/usePredict';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import {
  emat,
  formatRefs,
  LIMITS,
  metrics,
  normalize,
  parseRefsDetailed,
  PIDS,
  POLICIES,
  simulate,
  SWITCH_MODES,
  type Policy,
  type SwitchMode,
  type TlbInput,
} from './engine';
import { PRESETS } from './presets';
import { RefStrip, TlbTable } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
const ALPHAS = [0.5, 0.75, 0.9, 0.98, 0.99];

export default function TlbLesson() {
  const { t: tg, tl, withColon } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  // The mode and policy tabs are kept in the URL; switching them keeps the preset's references,
  // and the preset is shown as active only with its own mode and policy.
  const [urlMode, setUrlMode] = useLessonParam<'' | SwitchMode>('mode', '', ['', ...SWITCH_MODES]);
  const [urlPolicy, setUrlPolicy] = useLessonParam<'' | Policy>('policy', '', ['', ...POLICIES]);
  const [presetId, setPresetId] = useState(urlPreset);
  const [input, setInput] = useState<TlbInput>(() => {
    const base = structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input);
    return { ...base, mode: urlMode || base.mode, policy: urlPolicy || base.policy };
  });
  const norm = useMemo(() => normalize(input), [input]);
  const trace = useMemo(() => simulate(norm), [norm]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const final = useMemo(() => metrics(trace), [trace]);
  const now = useMemo(() => metrics(trace.slice(0, player.index + 1)), [trace, player.index]);
  const entriesId = useId();
  const tlbId = useId();
  const memId = useId();
  const refsId = useId();
  const [text, setText] = useState(formatRefs(norm.refs));
  useEffect(() => setText(formatRefs(norm.refs)), [norm.refs]);
  const [predictOn, setPredictOn] = useState(false);
  const questionFor = useCallback(
    (i: number): PredictQuestion | null => {
      const st = trace[i]!.state;
      if (!st.ref || (st.outcome !== 'hit' && st.outcome !== 'miss')) return null;
      return {
        prompt: t('predict.q', { ref: `${PIDS[st.ref.pid]}${st.ref.page}` }),
        options: [
          { id: 'hit', label: t('ref.hit') },
          { id: 'miss', label: t('ref.miss') },
        ],
        answer: st.outcome,
      };
    },
    [trace, t],
  );
  const predict = usePredict(player, predictOn, questionFor, trace);
  const markers = useMemo(
    () =>
      trace.flatMap((s, index): PlayerMarker[] => {
        if (s.state.outcome === 'flush') {
          return [{ index, tone: 'err', label: t(s.narration.key, s.narration.params) }];
        }
        if (s.state.outcome === 'miss' && s.state.evicted !== null) {
          return [{ index, tone: 'warn', label: t(s.narration.key, s.narration.params) }];
        }
        return [];
      }),
    [trace, t],
  );

  const edit = (next: TlbInput) => {
    setPresetId('');
    setUrlPreset(null);
    setInput(next);
  };
  // Rejected tokens are tied to the refs they produced, so the notice disappears once the refs
  // change some other way (preset, URL, a later valid entry).
  const [rejected, setRejected] = useState<{
    forRefs: string;
    tokens: string[];
    /** The typed list was longer than LIMITS.maxRefs and was cut. */
    cut: boolean;
  } | null>(null);
  const commitRefs = () => {
    const parsed = parseRefsDetailed(text);
    const refs = parsed.refs.slice(0, LIMITS.maxRefs);
    const cut = parsed.refs.length > LIMITS.maxRefs;
    setRejected(
      parsed.rejected.length > 0 || cut
        ? { forRefs: formatRefs(refs), tokens: parsed.rejected, cut }
        : null,
    );
    edit({ ...norm, refs });
  };
  const current = rejected && rejected.forRefs === formatRefs(norm.refs) ? rejected : null;
  const shownRejected = current?.tokens ?? [];

  return (
    <Workbench
      stage={
        <div className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <ScenarioTabs
              label={t('mode.label')}
              value={norm.mode}
              onChange={(m) => {
                setUrlMode(m as SwitchMode);
                setInput({ ...norm, mode: m as SwitchMode });
              }}
              scenarios={SWITCH_MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
            />
            <ScenarioTabs
              label={t('policy.label')}
              value={norm.policy}
              onChange={(p) => {
                setUrlPolicy(p as Policy);
                setInput({ ...norm, policy: p as Policy });
              }}
              scenarios={POLICIES.map((p) => ({ id: p, label: t(`policy.${p}` as StringKey) }))}
            />
          </div>
          <RefStrip
            refs={norm.refs}
            history={step.state.history}
            current={step.state.index}
            t={t}
          />
          <TlbTable
            state={step.state}
            prev={prevState(trace, player.index)}
            asid={norm.mode === 'asid'}
            t={t}
          />
          <MetricGrid>
            <Metric label={t('m.hits')} value={now.hits} />
            <Metric label={t('m.misses')} value={now.misses} />
            <Metric label={t('m.ratio')} value={`${(now.hitRatio * 100).toFixed(0)}%`} />
            <Metric
              label={t('m.avg')}
              value={`${now.average.toFixed(0)} ${t('m.ns')}`}
              hint={withColon(t('m.flushes')) + now.flushes}
            />
          </MetricGrid>
        </div>
      }
      controls={<Player player={predict.controls} markers={markers} />}
      notice={<PredictPanel predict={predict} enabled={predictOn} onToggle={setPredictOn} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="tlb.c" />,
        },
        {
          id: 'inputs',
          label: tg('panel.inputs'),
          content: (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                {PRESETS.map((p) => {
                  const on =
                    presetId === p.id &&
                    norm.mode === p.input.mode &&
                    norm.policy === p.input.policy;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={on}
                      className={`btn justify-start text-left ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                      onClick={() => {
                        setPresetId(p.id);
                        setUrlPreset(p.id);
                        setUrlMode(null);
                        setUrlPolicy(null);
                        setInput(structuredClone(p.input));
                        // another preset may share these refs: the old notice must not carry over
                        setRejected(null);
                      }}
                    >
                      {tl(p.label)}
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="flex flex-col gap-1">
                  <label htmlFor={entriesId} className="text-xs text-muted">
                    {t('in.entries')}
                  </label>
                  <NumberInput
                    id={entriesId}
                    value={norm.entries}
                    min={1}
                    max={LIMITS.maxEntries}
                    onChange={(v) => edit({ ...norm, entries: v })}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor={tlbId} className="text-xs text-muted">
                    {t('in.tlbNs')}
                  </label>
                  <NumberInput
                    id={tlbId}
                    value={norm.tlbNs}
                    min={0}
                    max={LIMITS.maxNs}
                    onChange={(v) => edit({ ...norm, tlbNs: v })}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor={memId} className="text-xs text-muted">
                    {t('in.memNs')}
                  </label>
                  <NumberInput
                    id={memId}
                    value={norm.memNs}
                    min={1}
                    max={LIMITS.maxNs}
                    onChange={(v) => edit({ ...norm, memNs: v })}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor={refsId} className="text-xs text-muted">
                  {t('in.refs')}
                </label>
                <div className="flex gap-2">
                  <input
                    id={refsId}
                    className="input min-w-0 flex-1 font-mono"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onBlur={commitRefs}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing) commitRefs();
                    }}
                  />
                  <button type="button" className="btn" onClick={commitRefs}>
                    {t('in.apply')}
                  </button>
                </div>
                {shownRejected.length > 0 && (
                  <p className="m-0 text-xs text-warn" role="status">
                    {t('in.rejected', { max: LIMITS.maxPage, list: shownRejected.join(' ') })}
                  </p>
                )}
                {current?.cut && (
                  <p className="m-0 text-xs text-warn" role="status">
                    {t('in.truncated', { max: LIMITS.maxRefs })}
                  </p>
                )}
              </div>
            </div>
          ),
        },
        {
          id: 'emat',
          label: t('panel.emat'),
          content: (
            <div className="flex flex-col gap-3">
              <p className="m-0 text-sm">{t('emat.intro', { t: norm.tlbNs, m: norm.memNs })}</p>
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="py-1 pr-2 font-medium">{t('emat.alpha')}</th>
                    <th className="py-1 pr-2 text-right font-medium">{t('emat.time')}</th>
                    <th className="py-1 text-right font-medium">{t('emat.slow')}</th>
                  </tr>
                </thead>
                <tbody>
                  {ALPHAS.map((a) => {
                    const v = emat(a, norm.tlbNs, norm.memNs);
                    return (
                      <tr key={a} className="border-t border-border/60">
                        <td className="py-1 pr-2 tabular-nums">{Math.round(a * 100)}%</td>
                        <td className="py-1 pr-2 text-right tabular-nums">{v.toFixed(1)}</td>
                        <td className="py-1 text-right tabular-nums">
                          ×{(v / norm.memNs).toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {final.refs > 0 && (
                <p className="m-0 text-sm font-semibold">
                  {t('emat.measured', {
                    a: (final.hitRatio * 100).toFixed(0),
                    avg: final.average.toFixed(1),
                  })}
                </p>
              )}
            </div>
          ),
        },
      ]}
    />
  );
}
