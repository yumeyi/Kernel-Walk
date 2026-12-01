import { useEffect, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { FormulaView } from '@/components/FormulaView';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberInput } from '@/components/NumberInput';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import {
  LIMITS as ARR,
  PAGE_SIZES,
  countFaults,
  normalizeArray,
  simulateArray,
  type ArrayInput,
  type Order,
} from './array';
import { arrayCode, pinCode } from './code';
import { simulatePin } from './pin';
import { ARRAY_PRESETS, PIN_PRESETS, type Mode } from './presets';
import { ArrayStage, PinStage } from './Stage';
import { strings, type StringKey } from './strings';
import {
  LIMITS as TLB,
  PAGE_BYTES,
  coveragePercent,
  formatBytes,
  tlbReach,
  type TlbInput,
} from './tlb';

const MODES: Mode[] = ['array', 'pin'];
const PRESET_IDS = [...ARRAY_PRESETS, ...PIN_PRESETS].map((p) => p.id);
const PAGE_LABEL: Record<number, StringKey> = {
  [PAGE_BYTES[0]]: 'tlb.page4k',
  [PAGE_BYTES[1]]: 'tlb.page2m',
  [PAGE_BYTES[2]]: 'tlb.page1g',
};

export default function VmConsiderationsLesson() {
  const { t: tg, tl, locale, withColon } = useI18n();
  const t = useLessonStrings(strings);
  const [mode, setMode] = useLessonParam<Mode>('mode', 'array', MODES);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', 'row', PRESET_IDS);
  const presets = mode === 'array' ? ARRAY_PRESETS : PIN_PRESETS;
  const [presetId, setPresetId] = useState<string>(
    (presets.find((p) => p.id === urlPreset) ?? presets[0]!).id,
  );
  // A preset of the other mode (e.g. `?mode=buddy&preset=reap`) shows this mode's first preset,
  // so drop it from the URL too; otherwise a shared link would not match the screen.
  useEffect(() => {
    if (!presets.some((p) => p.id === urlPreset)) setUrlPreset(null);
  }, [presets, urlPreset, setUrlPreset]);
  const [arrIn, setArrIn] = useState<ArrayInput>(() =>
    structuredClone((ARRAY_PRESETS.find((p) => p.id === urlPreset) ?? ARRAY_PRESETS[0]!).input),
  );
  const [locked, setLocked] = useState<boolean>(() => mode === 'pin' && urlPreset === 'pinned');
  const [tlb, setTlb] = useState<TlbInput>({
    entries: 64,
    pageBytes: PAGE_BYTES[0],
    workingSetMb: 256,
  });

  const arrNorm = useMemo(() => normalizeArray(arrIn), [arrIn]);
  const arrTrace = useMemo(() => simulateArray(arrNorm), [arrNorm]);
  const pinTrace = useMemo(() => simulatePin({ locked }), [locked]);
  const trace = mode === 'array' ? arrTrace : pinTrace;
  const player = usePlayer(trace.length, trace);
  const i = Math.min(player.index, trace.length - 1);
  const step = trace[i]!;

  const cmp = useMemo(
    () => ({
      row: countFaults({ ...arrNorm, order: 'row' }),
      col: countFaults({ ...arrNorm, order: 'col' }),
    }),
    [arrNorm],
  );
  const nf = (n: number, d = 0) => n.toLocaleString(locale, { maximumFractionDigits: d });
  // `.one` needs the number 1 itself; larger counts are formatted with separators
  const faults = (n: number) => t('cmp.faults', { n: n === 1 ? 1 : nf(n) });
  const edit = (patch: Partial<ArrayInput>) => {
    setPresetId('');
    setUrlPreset(null);
    setArrIn((a) => ({ ...a, ...patch }));
  };
  const r = tlbReach(tlb);

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('mode.group')}
        value={mode}
        onChange={(id) => {
          const m = id as Mode;
          setMode(m);
          const first = (m === 'array' ? ARRAY_PRESETS : PIN_PRESETS)[0]!;
          setPresetId(first.id);
          setUrlPreset(null);
          if (m === 'array') setArrIn(structuredClone(ARRAY_PRESETS[0]!.input));
          else setLocked(false);
        }}
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}`) }))}
      />
      <ScenarioTabs
        label={t('preset.label')}
        value={presetId}
        onChange={(id) => {
          setPresetId(id);
          setUrlPreset(id);
          if (mode === 'array')
            setArrIn(structuredClone(ARRAY_PRESETS.find((p) => p.id === id)!.input));
          else setLocked(PIN_PRESETS.find((p) => p.id === id)!.input.locked);
        }}
        scenarios={presets.map((p) => ({ id: p.id, label: tl(p.label) }))}
      />
      {mode === 'array' ? (
        <>
          <ArrayStage state={arrTrace[i]!.state} t={t} />
          <div className="rounded border border-border p-2 text-sm">
            <p className="label mb-1">{t('cmp.title')}</p>
            <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-1 p-0">
              <li>
                {withColon(t('cmp.row'))}
                <b>{faults(cmp.row.faults)}</b>
              </li>
              <li>
                {withColon(t('cmp.col'))}
                <b>{faults(cmp.col.faults)}</b>
              </li>
            </ul>
            <p className="mb-0 mt-1 text-xs text-muted">
              {cmp.col.faults === cmp.row.faults
                ? t('cmp.same')
                : t('cmp.ratio', { x: nf(cmp.col.faults / Math.max(1, cmp.row.faults), 1) })}
            </p>
          </div>
        </>
      ) : (
        <PinStage state={pinTrace[i]!.state} t={t} />
      )}
    </div>
  );

  const selectCls = 'input';
  const arrayInputs = (
    <div className="flex flex-col gap-3">
      {(
        [
          ['in.rows', 'rows', ARR.rows],
          ['in.cols', 'cols', ARR.cols],
          ['in.frames', 'frames', ARR.frames],
        ] as const
      ).map(([label, key, range]) => (
        <label key={key} className="flex flex-col gap-1 text-sm">
          <span className="label">{t(label)}</span>
          <NumberInput
            aria-label={t(label)}
            value={arrIn[key]}
            min={range[0]}
            max={range[1]}
            onChange={(v) => edit({ [key]: v })}
          />
        </label>
      ))}
      <label className="flex flex-col gap-1 text-sm">
        <span className="label">{t('in.page')}</span>
        <select
          className={selectCls}
          value={arrNorm.pageBytes}
          onChange={(e) => edit({ pageBytes: Number(e.target.value) })}
        >
          {PAGE_SIZES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="label">{t('in.order')}</span>
        <select
          className={selectCls}
          value={arrNorm.order}
          onChange={(e) => edit({ order: e.target.value as Order })}
        >
          <option value="row">{t('order.row')}</option>
          <option value="col">{t('order.col')}</option>
        </select>
      </label>
    </div>
  );

  const tlbPanel = (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-sm text-muted">{t('tlb.hint')}</p>
      <label className="flex flex-col gap-1 text-sm">
        <span className="label">{t('tlb.entries')}</span>
        <NumberInput
          aria-label={t('tlb.entries')}
          value={tlb.entries}
          min={TLB.entries[0]}
          max={TLB.entries[1]}
          onChange={(v) => setTlb((x) => ({ ...x, entries: v }))}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="label">{t('tlb.page')}</span>
        <select
          className={selectCls}
          value={tlb.pageBytes}
          onChange={(e) => setTlb((x) => ({ ...x, pageBytes: Number(e.target.value) }))}
        >
          {PAGE_BYTES.map((p) => (
            <option key={p} value={p}>
              {t(PAGE_LABEL[p]!)}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="label">{t('tlb.ws')}</span>
        <NumberInput
          aria-label={t('tlb.ws')}
          value={tlb.workingSetMb}
          min={TLB.workingSetMb[0]}
          max={TLB.workingSetMb[1]}
          onChange={(v) => setTlb((x) => ({ ...x, workingSetMb: v }))}
        />
      </label>
      <FormulaView
        caption={t('tlb.formula')}
        lines={[
          { lhs: t('tlb.lhs'), rhs: `${nf(tlb.entries)} × ${formatBytes(tlb.pageBytes)}` },
          { op: '=', rhs: formatBytes(r.reachBytes), result: true },
        ]}
      />
      <MetricGrid>
        <Metric label={t('tlb.reach')} value={formatBytes(r.reachBytes)} />
        <Metric
          label={t('tlb.coverage')}
          value={
            <span className={r.coverage >= 1 ? 'text-ok' : 'text-err'}>
              {coveragePercent(r.coverage, locale)}
            </span>
          }
        />
        <Metric label={t('tlb.needed')} value={nf(r.entriesNeeded)} />
      </MetricGrid>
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
          content: (
            <CodePanel
              code={mode === 'array' ? arrayCode : pinCode}
              active={step.marks}
              title={mode === 'array' ? 'traverse.c' : 'dma_pin.c'}
            />
          ),
        },
        ...(mode === 'array'
          ? [{ id: 'inputs', label: tg('panel.inputs'), content: arrayInputs }]
          : []),
        { id: 'tlb', label: t('tlb.title'), content: tlbPanel },
      ]}
    />
  );
}
