import { ScrollArea } from '@/components/ScrollArea';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { FormulaView, type FormulaLine } from '@/components/FormulaView';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberInput } from '@/components/NumberInput';
import { procFill, procInk } from '@/components/procColor';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import {
  LIMITS,
  METHODS,
  MIN_LIMITS,
  allocate,
  minFramesFor,
  normalize,
  type AllocInput,
  type Method,
  type MinFramesInput,
} from './engine';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function FrameAllocationLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [params, setParams] = useSearchParams();
  const rawMethod = params.get('method');
  // The method lives in local state (initialized from ?method=, else the preset's own method) and is
  // written to the URL together with the preset in one update: two separate setSearchParams calls in
  // one handler would overwrite each other.
  const [method, setMethodState] = useState<Method>(() =>
    METHODS.includes(rawMethod as Method)
      ? (rawMethod as Method)
      : (PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input.method,
  );
  const syncUrl = (presetId: string | null, m: Method) =>
    setParams(
      (prev) => {
        const c = new URLSearchParams(prev);
        if (presetId && presetId !== PRESETS[0]!.id) c.set('preset', presetId);
        else c.delete('preset');
        c.set('method', m);
        return c;
      },
      { replace: true },
    );
  const [activePreset, setActivePreset] = useState<string>(urlPreset);
  const [base, setBase] = useState<Omit<AllocInput, 'method'>>(() => {
    const { frames, procs, minFrames } = structuredClone(
      (PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input,
    );
    return { frames, procs, minFrames };
  });
  const [mf, setMf] = useState<MinFramesInput>({
    instrStraddles: true,
    operands: 2,
    indirectLevels: 1,
    operandStraddles: false,
  });

  const input = useMemo(() => normalize({ ...base, method }), [base, method]);
  const r = useMemo(() => allocate(input), [input]);
  const nf = (n: number, d = 0) => n.toLocaleString(locale, { maximumFractionDigits: d });
  const edit = (patch: Partial<typeof base>) => {
    setActivePreset('');
    syncUrl(null, method);
    setBase((b) => ({ ...b, ...patch }));
  };
  const setProc = (i: number, patch: Partial<{ pages: number; priority: number }>) =>
    edit({ procs: base.procs.map((p, j) => (j === i ? { ...p, ...patch } : p)) });

  const n = input.procs.length;
  const allocated = r.rows.reduce((s, x) => s + x.frames, 0);
  const needSum = r.rows.reduce((s, x) => s + x.need, 0);
  const S = input.procs.reduce((s, p) => s + p.pages, 0);
  const P = input.procs.reduce((s, p) => s + p.priority, 0);
  const minNeeded = minFramesFor(mf);

  const shown = method === 'equal' ? r.rows.slice(0, 1) : r.rows.slice(0, 3);
  const formulaLines: FormulaLine[] = shown.map((row, i) => ({
    lhs: method === 'equal' ? 'a' : `a${i + 1}`,
    op: '=',
    rhs:
      method === 'equal'
        ? `⌊${nf(input.frames)} / ${n}⌋ = ${nf(row.raw)}`
        : method === 'proportional'
          ? `⌊(${nf(input.procs[i]!.pages)} × ${nf(input.frames)}) / ${nf(S)}⌋ = ${nf(row.raw)}`
          : `⌊(${nf(input.procs[i]!.priority)} × ${nf(input.frames)}) / ${nf(P)}⌋ = ${nf(row.raw)}`,
    result: method === 'equal' || (i === shown.length - 1 && n <= 3),
  }));
  if (method !== 'equal' && n > 3)
    formulaLines.push({ op: '', rhs: t('formula.more', { n: n - 3 }), result: true });

  const noteFor = (i: number): string => {
    const row = r.rows[i]!;
    if (r.infeasible && row.frames < row.need) return t('note.starved');
    if (row.capped > 0) return t('note.capped', { n: row.capped });
    if (row.frames > row.raw && row.frames <= row.need) return t('note.raised');
    if (row.donated > 0) return t('note.donated', { n: row.donated });
    return '';
  };

  const methodLabel = (m: Method) => t(`method.${m}` as StringKey);

  const stage = (
    <div className="flex flex-col gap-4">
      <ScenarioTabs
        label={t('method.group')}
        value={method}
        onChange={(id) => {
          setMethodState(id as Method);
          syncUrl(activePreset || null, id as Method);
        }}
        scenarios={METHODS.map((m) => ({ id: m, label: methodLabel(m) }))}
      />
      <MetricGrid>
        <Metric label={t('out.allocated')} value={`${nf(allocated)} / ${nf(input.frames)}`} />
        <Metric label={t('out.pool')} value={nf(r.pool)} />
        <Metric label={t('out.minTotal')} value={nf(needSum)} />
        <Metric
          label={t('out.status')}
          value={
            <span className={`text-sm ${r.infeasible ? 'text-err' : 'text-ok'}`}>
              {r.infeasible ? t('out.statusBad', { n: r.starved }) : t('out.statusOk')}
            </span>
          }
        />
      </MetricGrid>

      <ScrollArea label={t('table.label')} className="rounded-lg border border-border">
        <table className="w-full min-w-[32rem] text-sm" aria-label={t('table.label')}>
          <thead className="bg-surface-2 text-left text-xs text-muted">
            <tr>
              <th className="px-3 py-2 font-medium">{t('col.proc')}</th>
              <th className="px-3 py-2 text-right font-medium">{t('col.pages')}</th>
              <th className="px-3 py-2 text-right font-medium">{t('col.share')}</th>
              <th className="px-3 py-2 font-medium">{t('col.final')}</th>
              <th className="px-3 py-2 text-right font-medium">{t('col.resident')}</th>
              <th className="px-3 py-2 font-medium">{t('col.note')}</th>
            </tr>
          </thead>
          <tbody>
            {r.rows.map((row, i) => {
              const pct = (row.frames / input.frames) * 100;
              return (
                <tr key={i} className="border-t border-border">
                  <td className="px-3 py-2">
                    <span
                      className="inline-block rounded px-2 py-0.5 font-mono text-xs"
                      style={{ background: procFill(i), color: procInk(i) }}
                    >
                      P{i + 1}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">
                    {nf(input.procs[i]!.pages)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">{nf(row.raw)}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <div
                        className="h-3 min-w-[4rem] flex-1 overflow-hidden rounded bg-surface-2"
                        role="img"
                        aria-label={t('chart.bar', { a: nf(row.frames), total: nf(input.frames) })}
                      >
                        <div
                          className="h-full transition-[width] duration-200"
                          style={{ width: `${pct}%`, background: procFill(i) }}
                        />
                      </div>
                      <span className="w-12 text-right font-mono tabular-nums">
                        {nf(row.frames)}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">
                    {row.residentRatio > 0 && row.residentRatio < 0.005
                      ? '<1'
                      : nf(row.residentRatio * 100, 0)}
                    %
                  </td>
                  <td className="px-3 py-2 text-xs text-muted">{noteFor(i)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </ScrollArea>

      <FormulaView caption={t(`formula.${method}` as StringKey)} lines={formulaLines} />
      <p className="text-xs text-muted">{t('formula.note')}</p>
    </div>
  );

  const inputs = (
    <div className="flex flex-col gap-4">
      <div>
        <p className="label mb-1.5">{t('in.presets')}</p>
        <div className="flex flex-col gap-1.5">
          {PRESETS.map((p) => {
            const on = activePreset === p.id && method === p.input.method;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                className={`btn justify-start text-left text-xs ${
                  on ? 'border-accent bg-accent/10 text-accent' : ''
                }`}
                onClick={() => {
                  const { frames, procs, minFrames, method: m } = structuredClone(p.input);
                  setActivePreset(p.id);
                  setMethodState(m);
                  syncUrl(p.id, m);
                  setBase({ frames, procs, minFrames });
                }}
              >
                {tl(p.label)}
              </button>
            );
          })}
        </div>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        <span className="label">{t('in.frames')}</span>
        <NumberInput
          aria-label={t('in.frames')}
          value={base.frames}
          min={LIMITS.frames[0]}
          max={LIMITS.frames[1]}
          onChange={(v) => edit({ frames: v })}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="label">{t('in.min')}</span>
        <NumberInput
          aria-label={t('in.min')}
          value={base.minFrames}
          min={LIMITS.minFrames[0]}
          max={LIMITS.minFrames[1]}
          onChange={(v) => edit({ minFrames: v })}
        />
        <span className="text-xs text-muted">{t('in.minHint')}</span>
      </label>
      <div>
        <p className="label mb-1.5">{t('in.procs')}</p>
        <ul className="flex flex-col gap-2">
          {base.procs.map((p, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2">
              <span
                className="inline-block w-9 rounded px-1.5 py-0.5 text-center font-mono text-xs"
                style={{ background: procFill(i), color: procInk(i) }}
              >
                P{i + 1}
              </span>
              <NumberInput
                aria-label={t('in.pagesOf', { n: i + 1 })}
                className="input w-20 font-mono"
                value={p.pages}
                min={LIMITS.pages[0]}
                max={LIMITS.pages[1]}
                onChange={(v) => setProc(i, { pages: v })}
              />
              <span className="text-xs text-muted">{t('in.pages')}</span>
              {method === 'priority' && (
                <>
                  <NumberInput
                    aria-label={t('in.priorityOf', { n: i + 1 })}
                    className="input w-16 font-mono"
                    value={p.priority}
                    min={LIMITS.priority[0]}
                    max={LIMITS.priority[1]}
                    onChange={(v) => setProc(i, { priority: v })}
                  />
                  <span className="text-xs text-muted">{t('in.priority')}</span>
                </>
              )}
              <button
                type="button"
                className="btn px-2 text-xs"
                disabled={base.procs.length <= LIMITS.procs[0]}
                aria-label={t('in.remove', { n: i + 1 })}
                onClick={() => edit({ procs: base.procs.filter((_, j) => j !== i) })}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="btn mt-2 text-xs"
          disabled={base.procs.length >= LIMITS.procs[1]}
          onClick={() =>
            edit({ procs: [...base.procs, { pages: 50, priority: 1 }].slice(0, LIMITS.procs[1]) })
          }
        >
          {t('in.add')}
        </button>
      </div>
    </div>
  );

  const toggle = (key: 'instrStraddles' | 'operandStraddles', label: string) => (
    <label className="flex items-start gap-2 text-sm">
      <input
        type="checkbox"
        className="mt-1"
        checked={mf[key]}
        onChange={(e) => setMf((m) => ({ ...m, [key]: e.target.checked }))}
      />
      <span>{label}</span>
    </label>
  );

  const per = mf.operandStraddles ? 2 : 1;
  const minPanel = (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">{t('min.hint')}</p>
      {toggle('instrStraddles', t('min.instr'))}
      <label className="flex flex-col gap-1 text-sm">
        <span className="label">{t('min.operands')}</span>
        <NumberInput
          aria-label={t('min.operands')}
          value={mf.operands}
          min={MIN_LIMITS.operands[0]}
          max={MIN_LIMITS.operands[1]}
          onChange={(v) => setMf((m) => ({ ...m, operands: v }))}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="label">{t('min.indirect')}</span>
        <NumberInput
          aria-label={t('min.indirect')}
          value={mf.indirectLevels}
          min={MIN_LIMITS.indirect[0]}
          max={MIN_LIMITS.indirect[1]}
          onChange={(v) => setMf((m) => ({ ...m, indirectLevels: v }))}
        />
      </label>
      {toggle('operandStraddles', t('min.operandSplit'))}
      <FormulaView
        caption={t('min.formula')}
        lines={[
          { lhs: 'min', rhs: 'instr + operands × (1 + indirect) × pagesPerRef' },
          {
            op: '=',
            rhs: `${mf.instrStraddles ? 2 : 1} + ${mf.operands} × (1 + ${mf.indirectLevels}) × ${per}`,
          },
          { op: '=', rhs: String(minNeeded), result: true },
        ]}
      />
      <p className="text-xs text-muted">{t('min.legend')}</p>
      <button
        type="button"
        className="btn text-xs"
        disabled={minNeeded > LIMITS.minFrames[1] || minNeeded === base.minFrames}
        onClick={() => edit({ minFrames: Math.max(LIMITS.minFrames[0], minNeeded) })}
      >
        {t('min.apply', { n: minNeeded })}
      </button>
    </div>
  );

  return (
    <Workbench
      stage={stage}
      panels={[
        { id: 'inputs', label: tg('panel.inputs'), content: inputs },
        { id: 'min', label: t('min.title'), content: minPanel },
      ]}
    />
  );
}
