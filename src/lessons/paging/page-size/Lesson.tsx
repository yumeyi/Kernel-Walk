import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { FormulaView } from '@/components/FormulaView';
import { LineChart } from '@/components/LineChart';
import { LINE_CHART_MIN_WIDTH } from '@/components/lineChartSize';
import { ScrollArea } from '@/components/ScrollArea';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberSlider } from '@/components/NumberSlider';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { compute, overheadAt, overheadCurve, splitBytes, type PageSizeInput } from './engine';
import { PRESETS, RANGES } from './presets';
import { strings } from './strings';

const DEFAULT_PRESET_ID = PRESETS[0]!.id;
const PRESET_IDS = PRESETS.map((p) => p.id);

export default function PageSizeLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', DEFAULT_PRESET_ID, PRESET_IDS);
  const [activePreset, setActivePreset] = useState<string>(urlPreset);
  const [input, setInput] = useState<PageSizeInput>(
    () => (PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input,
  );
  const r = useMemo(() => compute(input), [input]);
  // one copy of the overhead formula: the engine's, split into its two terms
  const parts = overheadAt(r.procBytes, input.pteBytes, r.pageBytes);
  const curve = useMemo(
    () => overheadCurve(r.procBytes, input.pteBytes),
    [r.procBytes, input.pteBytes],
  );
  const set = (patch: Partial<PageSizeInput>) => {
    setActivePreset('');
    setUrlPreset(null);
    setInput((i) => ({ ...i, ...patch }));
  };

  const nf = (n: number, digits = 2) => n.toLocaleString(locale, { maximumFractionDigits: digits });
  const bytes = (n: number) => {
    const { value, unit } = splitBytes(n);
    return `${nf(value, unit === 'B' ? 0 : 2)} ${unit}`;
  };
  const pow2 = (bits: number) => `2^${bits}`;

  const allY = curve.flatMap((c) => [c.table, c.waste, c.total]);
  const yLo = Math.min(...allY) / 1.5;
  const yHi = Math.max(...allY) * 1.5;
  const yTicks = Array.from({ length: 40 }, (_, i) => 2 ** i).filter(
    (v) => v >= yLo && v <= yHi && Math.log2(v) % 4 === 0,
  );
  const here = curve.find((c) => c.page === r.pageBytes);
  const sizeLabel = bytes(r.pageBytes);

  const big = (n: number, bits: number) => (n < 1e9 ? nf(n, 0) : `2^${bits}`);
  /** Like big() for a count that need not be a power of two (the entry size is any byte count). */
  const bigN = (n: number) => {
    const bits = Math.log2(n);
    return n < 1e9 ? nf(n, 0) : Number.isInteger(bits) ? `2^${bits}` : `≈ 2^${nf(bits, 1)}`;
  };
  const pteState = r.spareEntryBits < 0 ? 'err' : r.spareEntryBits < 8 ? 'warn' : '';
  const sp = t('sym.pages');

  const stage = (
    <div className="flex flex-col gap-4">
      {r.clamped && <p className="m-0 text-xs text-warn">{t('out.clamped')}</p>}
      {r.procClamped && <p className="m-0 text-xs text-warn">{t('out.procClamped')}</p>}
      {r.pageExceedsProc && <p className="m-0 text-xs text-warn">{t('out.exceeds')}</p>}
      <MetricGrid>
        <Metric label={t('out.offset')} value={r.offsetBits} />
        <Metric label={t('out.pageNo')} value={r.pageNumberBits} />
        <Metric label={t('out.frameNo')} value={r.frameNumberBits} />
        <Metric
          label={t('out.pteBits')}
          value={
            <span
              className={pteState === 'err' ? 'text-err' : pteState === 'warn' ? 'text-warn' : ''}
            >
              {r.spareEntryBits < 0
                ? t('out.pteBitsBad')
                : r.spareEntryBits < 8
                  ? t('out.pteBitsLow', { n: r.spareEntryBits })
                  : r.spareEntryBits}
            </span>
          }
        />
        <Metric label={t('out.pages')} value={big(r.pages, r.pageNumberBits)} />
        <Metric label={t('out.frames')} value={big(r.frames, r.frameNumberBits)} />
        <Metric label={t('out.flat')} value={bytes(r.flatTableBytes)} />
        <Metric label={t('out.flatPages')} value={bigN(r.flatTablePages)} />
        <Metric label={t('out.waste')} value={bytes(r.lastPageWaste)} />
        <Metric
          label={t(r.pageExceedsProc ? 'out.overheadOne' : 'out.overhead')}
          value={
            // a page far larger than the process: a multiple reads better than 1,638,300%
            r.overheadShare >= 10
              ? t('out.shareTimes', { v: bytes(r.expectedOverhead), x: nf(r.overheadShare, 0) })
              : t('out.share', { v: bytes(r.expectedOverhead), p: nf(r.overheadShare * 100, 1) })
          }
        />
        <Metric label={t('out.optimal')} value={bytes(r.optimalBytes)} />
      </MetricGrid>
      <FormulaView
        caption={t('formula.bits')}
        lines={[
          {
            lhs: 'm',
            op: '=',
            rhs: `${input.vaBits} = (m − n) + n = ${r.pageNumberBits} + ${r.offsetBits}`,
          },
          {
            lhs: 'r',
            op: '=',
            rhs: `${input.paBits} = (r − n) + n = ${r.frameNumberBits} + ${r.offsetBits}`,
          },
        ]}
      />
      <FormulaView
        caption={t('formula.table')}
        lines={[
          {
            lhs: sp,
            rhs:
              r.pages < 1e9
                ? `2^(m − n) = ${pow2(r.pageNumberBits)} = ${nf(r.pages, 0)}`
                : `2^(m − n) = ${pow2(r.pageNumberBits)}`,
          },
          {
            lhs: t('sym.table'),
            rhs: `${sp} × e = ${big(r.pages, r.pageNumberBits)} × ${input.pteBytes} B`,
          },
          { rhs: bytes(r.flatTableBytes), result: true },
        ]}
      />
      <FormulaView
        caption={t('formula.overhead')}
        lines={
          r.pageExceedsProc
            ? [
                { lhs: t('sym.overhead'), rhs: 'e + (P − s)' },
                {
                  rhs: `${input.pteBytes} B + (${sizeLabel} − ${bytes(r.procBytes)}) = ${bytes(r.expectedOverhead)}`,
                  result: true,
                },
              ]
            : [
                { lhs: t('sym.overhead'), rhs: 's·e / P + P / 2' },
                {
                  rhs: `${bytes(r.procBytes)} × ${input.pteBytes} B / ${sizeLabel} + ${sizeLabel} / 2`,
                },
                {
                  rhs: `${bytes(parts.table)} + ${bytes(parts.waste)} = ${bytes(r.expectedOverhead)}`,
                  result: true,
                },
              ]
        }
      />
      <FormulaView
        caption={t('formula.optimal')}
        lines={[
          { lhs: t('sym.best'), rhs: '√(2 · s · e)' },
          {
            rhs: `√(2 × ${bytes(r.procBytes)} × ${input.pteBytes} B) ≈ ${bytes(r.optimalBytes)}`,
            result: true,
          },
        ]}
      />
      <ScrollArea label={t('chart.title')} minWidth={LINE_CHART_MIN_WIDTH}>
        <LineChart
          title={t('chart.title')}
          series={[
            { label: t('chart.table'), points: curve.map((c) => [c.page, c.table] as const) },
            { label: t('chart.waste'), points: curve.map((c) => [c.page, c.waste] as const) },
            { label: t('chart.total'), points: curve.map((c) => [c.page, c.total] as const) },
          ]}
          x={{
            domain: [2 ** RANGES.pageShift[0], 2 ** RANGES.pageShift[1]],
            log: true,
            label: t('chart.x'),
            ticks: [
              2 ** 10,
              2 ** 12,
              2 ** 14,
              2 ** 16,
              2 ** 18,
              2 ** 20,
              2 ** 22,
              2 ** 24,
              2 ** 26,
              2 ** 28,
              2 ** 30,
            ],
            format: (v) => bytes(v),
          }}
          y={{
            domain: [yLo, yHi],
            log: true,
            label: t('chart.y'),
            ticks: yTicks,
            format: (v) => bytes(v),
          }}
          marker={
            here
              ? { x: here.page, y: here.total, label: t('chart.you', { size: sizeLabel }) }
              : undefined
          }
          onSelectX={(x) =>
            set({
              pageShift: Math.max(
                RANGES.pageShift[0],
                Math.min(RANGES.pageShift[1], Math.round(Math.log2(x))),
              ),
            })
          }
        />
      </ScrollArea>
    </div>
  );

  const inputs = (
    <div className="flex flex-col gap-4">
      <div>
        <p className="label mb-1.5">{t('in.presets')}</p>
        <div className="flex flex-col gap-1.5">
          {PRESETS.map((p) => {
            const on = activePreset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                className={`btn justify-start text-left text-xs ${
                  on ? 'border-accent bg-accent/10 text-accent' : ''
                }`}
                onClick={() => {
                  setActivePreset(p.id);
                  setUrlPreset(p.id);
                  setInput(p.input);
                }}
              >
                {tl(p.label)}
              </button>
            );
          })}
        </div>
      </div>
      <NumberSlider
        label={t('in.va')}
        value={input.vaBits}
        min={RANGES.vaBits[0]}
        max={RANGES.vaBits[1]}
        unit={t('in.bitUnit')}
        onChange={(v) => set({ vaBits: Math.round(v) })}
      />
      <NumberSlider
        label={t('in.pa')}
        value={input.paBits}
        min={RANGES.paBits[0]}
        max={RANGES.paBits[1]}
        unit={t('in.bitUnit')}
        onChange={(v) => set({ paBits: Math.round(v) })}
      />
      <NumberSlider
        label={t('in.shift')}
        value={input.pageShift}
        min={RANGES.pageShift[0]}
        max={RANGES.pageShift[1]}
        hint={t('in.shiftHint', { size: sizeLabel })}
        onChange={(v) => set({ pageShift: Math.round(v) })}
      />
      <NumberSlider
        label={t('in.pte')}
        value={input.pteBytes}
        min={RANGES.pteBytes[0]}
        max={RANGES.pteBytes[1]}
        unit="B"
        onChange={(v) => set({ pteBytes: Math.round(v) })}
      />
      <NumberSlider
        label={t('in.proc')}
        value={input.procKiB}
        min={RANGES.procKiB[0]}
        max={RANGES.procKiB[1]}
        log
        integer
        unit="KB"
        onChange={(v) => set({ procKiB: v })}
      />
    </div>
  );

  return (
    <Workbench
      stage={stage}
      panels={[{ id: 'inputs', label: tg('panel.inputs'), content: inputs }]}
    />
  );
}
