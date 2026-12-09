import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberSlider } from '@/components/NumberSlider';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { codeFor } from './code';
import {
  compareModes,
  LIMITS,
  metrics,
  MODES,
  simulate,
  type HmtInput,
  type HmtMetrics,
  type HmtMode,
  type OpKind,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

/** A run stopped at the cycle limit: its cycle count is a lower bound (S-cpu-scheduling-06). */
const atLeast = (m: HmtMetrics, v: number) => (m.truncated ? `≥ ${v}` : v);
/** A run stopped at the cycle limit: the other counts and IPC cover only the simulated cycles. */
const partial = (m: HmtMetrics, v: string | number) => (m.truncated ? `${v}*` : v);

export default function HardwareMultithreadingLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [urlMode, setUrlMode] = useLessonParam<'' | HmtMode>('mode', '', ['', ...MODES]);
  const initialPreset = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  // The preset whose data is loaded; it is shown as active only while its own mode is selected,
  // so a mode switch keeps `?preset=` and a reload shows the same data under the new mode.
  const [activePreset, setActivePreset] = useState<string>(initialPreset.id);
  const [input, setInput] = useState<HmtInput>(() => {
    const base = structuredClone(initialPreset.input);
    return urlMode ? { ...base, mode: urlMode } : base;
  });
  const [activePanel, setActivePanel] = useState('code');

  const trace = useMemo(() => simulate(input), [input]);
  const lastState = trace[trace.length - 1]!.state;
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const summary = useMemo(() => metrics(trace), [trace]);
  const comparison = useMemo(
    () => (activePanel === 'compare' ? compareModes(input) : []),
    [activePanel, input],
  );
  const code = codeFor(input.mode);

  const edit = (next: HmtInput) => {
    setActivePreset('');
    setUrlPreset(null);
    setInput(next);
  };

  const toggleOp = (thread: 0 | 1, index: number) => {
    const key = thread === 0 ? 'ops0' : 'ops1';
    const nextOps = input[key].map((o, i) =>
      i === index ? ((o === 'C' ? 'M' : 'C') as OpKind) : o,
    );
    edit({ ...input, [key]: nextOps });
  };

  const changeLen = (thread: 0 | 1, delta: number) => {
    const key = thread === 0 ? 'ops0' : 'ops1';
    const cur = input[key];
    if (delta > 0 && cur.length < LIMITS.maxOps) {
      edit({ ...input, [key]: [...cur, 'C'] });
    } else if (delta < 0 && cur.length > LIMITS.minOps) {
      edit({ ...input, [key]: cur.slice(0, -1) });
    }
  };

  const stage = (
    <div className="flex flex-col gap-3">
      <div
        className="flex flex-wrap items-center gap-1.5"
        role="group"
        aria-label={t('presets.label')}
      >
        {PRESETS.map((p) => {
          const on = activePreset === p.id && input.mode === p.input.mode;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              className={`btn text-xs ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
              onClick={() => {
                setActivePreset(p.id);
                setUrlPreset(p.id);
                setUrlMode(null);
                setInput(structuredClone(p.input));
              }}
            >
              {tl(p.label)}
            </button>
          );
        })}
      </div>

      <ScenarioTabs
        label={t('mode.label')}
        value={input.mode}
        onChange={(m) => {
          const mode = m as HmtMode;
          setUrlMode(mode);

          setInput((prev) => ({ ...prev, mode }));
        }}
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
      />

      <Stage
        state={step.state}
        totalCycles={summary.cycles}
        ops={[input.ops0, input.ops1]}
        onSeek={(c) => player.seek(c)}
        t={t}
      />

      {lastState.truncated && (
        <p
          role="alert"
          className="m-0 rounded-md border border-warn/60 bg-warn/10 px-3 py-1.5 text-xs text-warn"
        >
          {t('stage.truncated', { max: LIMITS.maxCycles })}
        </p>
      )}

      <MetricGrid>
        <Metric label={t('m.cycles')} value={atLeast(summary, summary.cycles)} />
        {/* two decimals, like the narration (IPC = 1.00) */}
        <Metric label={t('m.ipc')} value={partial(summary, summary.ipc.toFixed(2))} />
        <Metric label={t('m.stalls')} value={partial(summary, summary.stallCycles)} />
        {input.mode === 'coarse' && (
          <Metric label={t('m.flushes')} value={partial(summary, summary.flushCycles)} />
        )}
        {input.mode === 'smt' && (
          <Metric label={t('m.dual')} value={partial(summary, summary.dualIssueCycles)} />
        )}
      </MetricGrid>
    </div>
  );

  const inputsPanel = (
    <div className="flex flex-col gap-4">
      <NumberSlider
        label={t('in.stallLen')}
        value={input.stallLen}
        min={LIMITS.stallLen[0]}
        max={LIMITS.stallLen[1]}
        step={1}
        onChange={(v) => edit({ ...input, stallLen: Math.round(v) })}
      />
      {/* the pipeline flush only exists in coarse-grained switching */}
      {input.mode === 'coarse' && (
        <NumberSlider
          label={t('in.switchCost')}
          value={input.switchCost}
          min={LIMITS.switchCost[0]}
          max={LIMITS.switchCost[1]}
          step={1}
          onChange={(v) => edit({ ...input, switchCost: Math.round(v) })}
        />
      )}
      {([0, 1] as const).map((h) => {
        const ops = h === 0 ? input.ops0 : input.ops1;
        return (
          <div key={h} className="flex flex-col gap-1.5">
            <p className="label m-0">{t(h === 0 ? 'in.ops0' : 'in.ops1')}</p>
            <div className="flex flex-wrap gap-1">
              {ops.map((op, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`btn h-7 w-7 justify-center p-0 font-mono text-xs ${
                    op === 'M' ? 'border-warn/60 bg-warn/15 text-warn' : ''
                  }`}
                  aria-label={t('in.opLabel', { h: `H${h}`, n: idx + 1, op })}
                  onClick={() => toggleOp(h, idx)}
                >
                  {op}
                </button>
              ))}
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                className="btn py-0.5 text-xs"
                disabled={ops.length <= LIMITS.minOps}
                aria-label={t('in.remOpAria', { h: `H${h}` })}
                onClick={() => changeLen(h, -1)}
              >
                {t('in.remOp')}
              </button>
              <button
                type="button"
                className="btn py-0.5 text-xs"
                disabled={ops.length >= LIMITS.maxOps}
                aria-label={t('in.addOpAria', { h: `H${h}` })}
                onClick={() => changeLen(h, 1)}
              >
                {t('in.addOp')}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );

  const comparePanel = (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs tabular-nums">
        <thead>
          <tr className="border-b border-border text-left text-muted">
            <th className="py-1 pr-2 font-medium">{t('cmp.mode')}</th>
            <th className="px-2 font-medium">{t('cmp.cycles')}</th>
            <th className="px-2 font-medium">{t('cmp.ipc')}</th>
            <th className="px-2 font-medium">{t('cmp.flushes')}</th>
            <th className="px-2 font-medium">{t('cmp.stalls')}</th>
          </tr>
        </thead>
        <tbody>
          {comparison.map((c) => (
            <tr
              key={c.mode}
              className={`border-b border-border/60 ${
                c.mode === input.mode ? 'bg-accent/10 font-semibold' : ''
              }`}
            >
              <th scope="row" className="py-1.5 pr-2 text-left font-medium">
                {t(`mode.${c.mode}` as StringKey)}
              </th>
              <td className="px-2 font-mono">{atLeast(c.metrics, c.metrics.cycles)}</td>
              <td className="px-2 font-mono">{partial(c.metrics, c.metrics.ipc.toFixed(2))}</td>
              <td className="px-2 font-mono">{partial(c.metrics, c.metrics.flushCycles)}</td>
              <td className="px-2 font-mono">{partial(c.metrics, c.metrics.stallCycles)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {comparison.some((c) => c.metrics.truncated) && (
        <p className="m-0 mt-2 text-[11px] text-muted">
          {t('cmp.partial', { max: LIMITS.maxCycles })}
        </p>
      )}
    </div>
  );

  return (
    <Workbench
      onPanelChange={setActivePanel}
      stage={stage}
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title={`${input.mode}.c`} />,
        },
        { id: 'inputs', label: tg('panel.inputs'), content: inputsPanel },
        { id: 'compare', label: t('panel.compare'), content: comparePanel },
      ]}
    />
  );
}
