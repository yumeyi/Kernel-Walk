import { useId, useMemo, useState } from 'react';
import { useAdjustNote } from '@/components/useAdjustNote';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberInput } from '@/components/NumberInput';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import {
  compareModels,
  formatBursts,
  LIMITS,
  metrics,
  MODELS,
  parseBursts,
  simulate,
  type Input,
  type Model,
} from './engine';
import { PRESETS } from './presets';
import { ModelStage, StateTimeline } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

function ProgramRow({
  index,
  value,
  bound,
  showBound,
  onChange,
  onBound,
  onRemove,
  canRemove,
  t,
}: {
  index: number;
  value: string;
  bound: boolean;
  showBound: boolean;
  onChange: (text: string) => boolean;
  onBound: (b: boolean) => void;
  onRemove: () => void;
  canRemove: boolean;
  t: (key: StringKey, params?: Record<string, string | number>) => string;
}) {
  const id = useId();
  const [text, setText] = useState(value);
  const [bad, setBad] = useState(false);
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setText(value);
    setBad(false);
  }
  const adjust = useAdjustNote(value);
  const commit = () => {
    const ok = onChange(text);
    setBad(!ok);
    // lengths above the limit are clamped and neighbouring bursts of one kind merged
    const bursts = ok ? parseBursts(text) : null;
    if (bursts) adjust.check(false, text.toUpperCase(), formatBursts(bursts));
  };
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs text-muted">
        {t('in.program', { i: index })}
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id={id}
          className="input w-40 font-mono"
          value={text}
          aria-invalid={bad}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) commit();
          }}
        />
        {showBound && (
          <label className="flex items-center gap-1 text-xs">
            <input type="checkbox" checked={bound} onChange={(e) => onBound(e.target.checked)} />
            {t('in.bound')}
          </label>
        )}
        <button
          type="button"
          className="btn text-xs"
          disabled={!canRemove}
          onClick={onRemove}
          aria-label={t('in.removeOf', { i: index })}
        >
          {t('in.remove')}
        </button>
      </div>
      {bad && <p className="m-0 text-xs text-err">{t('in.invalid', { max: LIMITS.bursts })}</p>}
      {!bad && adjust.note}
    </div>
  );
}

export default function ThreadingModelsLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [urlModel, setUrlModel] = useLessonParam<'' | Model>('model', '', ['', ...MODELS]);
  const [activePreset, setActivePreset] = useState(urlPreset);
  const [input, setInput] = useState<Input>(() => {
    const start = structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input);
    return urlModel ? { ...start, model: urlModel } : start;
  });
  const [epoch, setEpoch] = useState(0);
  // stable row keys, so removing a row never hands its unsaved text to the row below it
  const [rows, setRows] = useState(() => ({
    keys: input.threads.map((_, i) => i),
    next: input.threads.length,
  }));
  const freshRows = (n: number) =>
    setRows((r) => ({ keys: Array.from({ length: n }, (_, i) => r.next + i), next: r.next + n }));
  const [panel, setPanel] = useState('code');
  const poolId = useId();
  const coresId = useId();

  const trace = useMemo(() => simulate(input), [input]);
  const player = usePlayer(trace.length, `${epoch}:${trace.length}`);
  const step = trace[player.index]!;
  const m = metrics(step.state, input.cores);
  const comparison = useMemo(
    () => (panel === 'compare' ? compareModels(input) : []),
    [panel, input],
  );
  const burstCounts = input.threads.map((th) => th.bursts.length);

  const edit = (next: Input, custom = true) => {
    if (custom) {
      setActivePreset('');
      setUrlPreset(null);
    }
    setInput(next);
    setEpoch((e) => e + 1);
  };

  return (
    <Workbench
      onPanelChange={setPanel}
      stage={
        <div className="flex flex-col gap-3">
          <ScenarioTabs
            label={t('model.label')}
            value={input.model}
            onChange={(model) => {
              setUrlModel(model as Model);
              edit({ ...input, model: model as Model }, false);
            }}
            scenarios={MODELS.map((x) => ({ id: x, label: t(`model.${x}` as StringKey) }))}
          />
          <p className="m-0 text-sm text-muted">{t(`model.${input.model}.desc` as StringKey)}</p>
          <ModelStage state={step.state} bursts={burstCounts} t={t} />
          <MetricGrid>
            <Metric label={t('m.time')} value={`${m.time} ${t('m.unit')}`} />
            <Metric label={t('m.util')} value={`${m.utilPct}%`} />
            <Metric label={t('m.stall')} value={m.stall} hint={t('m.stallHint')} />
            <Metric label={t('m.peak')} value={m.peak} />
          </MetricGrid>
          <StateTimeline trace={trace} index={player.index} t={t} />
        </div>
      }
      controls={<Player player={player} />}
      narration={
        t(step.narration.key, step.narration.params) +
        (step.narration.params?.alsoDone
          ? `${locale === 'zh-TW' ? '' : ' '}${t(Number(step.narration.params.alsoDoneN) > 1 ? 'tick.alsoDoneMany' : 'tick.alsoDone', { ids: step.narration.params.alsoDone })}`
          : '')
      }
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="klt.c" />,
        },
        {
          id: 'inputs',
          label: tg('panel.inputs'),
          content: (
            <div className="flex flex-col gap-3">
              <div>
                <p className="label mb-1.5">{t('in.presets')}</p>
                <div className="flex flex-col gap-1.5">
                  {PRESETS.map((p) => {
                    // a preset is only “on” in the model it was written for (?model= can override it)
                    const on = activePreset === p.id && p.input.model === input.model;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={on}
                        className={`btn justify-start text-left text-xs ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                        onClick={() => {
                          setActivePreset(p.id);
                          setUrlPreset(p.id);
                          setUrlModel(null);
                          setInput(structuredClone(p.input));
                          freshRows(p.input.threads.length);
                          setEpoch((e) => e + 1);
                        }}
                      >
                        {tl(p.label)}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor={coresId} className="text-xs text-muted">
                    {t('in.cores')}
                  </label>
                  <NumberInput
                    id={coresId}
                    className="input w-20 font-mono"
                    value={input.cores}
                    min={1}
                    max={LIMITS.cores}
                    onChange={(cores) => edit({ ...input, cores })}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor={poolId} className="text-xs text-muted">
                    {t('in.pool')}
                  </label>
                  <NumberInput
                    id={poolId}
                    className="input w-20 font-mono"
                    value={input.pool}
                    min={1}
                    max={LIMITS.pool}
                    onChange={(pool) => edit({ ...input, pool })}
                  />
                </div>
              </div>
              <p className="m-0 text-xs text-muted">{t('in.hint')}</p>
              {input.threads.map((th, i) => (
                <ProgramRow
                  key={rows.keys[i] ?? `extra-${i}`}
                  index={i}
                  value={formatBursts(th.bursts)}
                  bound={th.bound}
                  showBound={input.model === 'twoLevel'}
                  t={t}
                  canRemove={input.threads.length > 1}
                  onChange={(text) => {
                    const bursts = parseBursts(text);
                    if (!bursts) return false;
                    edit({
                      ...input,
                      threads: input.threads.map((x, j) => (j === i ? { ...x, bursts } : x)),
                    });
                    return true;
                  }}
                  onBound={(bound) =>
                    edit({
                      ...input,
                      threads: input.threads.map((x, j) => (j === i ? { ...x, bound } : x)),
                    })
                  }
                  onRemove={() => {
                    setRows((r) => ({ ...r, keys: r.keys.filter((_, j) => j !== i) }));
                    edit({ ...input, threads: input.threads.filter((_, j) => j !== i) });
                  }}
                />
              ))}
              <button
                type="button"
                className="btn"
                disabled={input.threads.length >= LIMITS.threads}
                onClick={() => {
                  setRows((r) => ({ keys: [...r.keys, r.next], next: r.next + 1 }));
                  edit({
                    ...input,
                    threads: [
                      ...input.threads,
                      {
                        bound: false,
                        bursts: [
                          { kind: 'cpu', len: 3 },
                          { kind: 'io', len: 4 },
                          { kind: 'cpu', len: 3 },
                        ],
                      },
                    ],
                  });
                }}
              >
                {t('in.add')}
              </button>
            </div>
          ),
        },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <div className="flex flex-col gap-2">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="py-1 pr-2 font-medium">{t('cmp.model')}</th>
                    <th className="py-1 pr-2 text-right font-medium">{t('cmp.time')}</th>
                    <th className="py-1 pr-2 text-right font-medium">{t('cmp.util')}</th>
                    <th className="py-1 text-right font-medium">{t('cmp.stall')}</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.map((c) => (
                    <tr
                      key={c.model}
                      className={`border-t border-border/60 ${c.model === input.model ? 'bg-accent/10 font-semibold' : ''}`}
                    >
                      <th scope="row" className="py-1 pr-2 text-left font-medium">
                        {t(`model.${c.model}` as StringKey)}
                      </th>
                      <td className="py-1 pr-2 text-right tabular-nums">
                        {c.time}
                        {c.truncated ? ` ${t('cmp.truncated')}` : ''}
                      </td>
                      <td className="py-1 pr-2 text-right tabular-nums">{c.utilPct}%</td>
                      <td className="py-1 text-right tabular-nums">{c.stall}</td>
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
