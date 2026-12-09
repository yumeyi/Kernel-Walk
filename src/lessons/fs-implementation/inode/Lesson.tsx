import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { FormulaView } from '@/components/FormulaView';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberSlider } from '@/components/NumberSlider';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { InodeTreeSvg } from './InodeTreeSvg';
import {
  BLOCK_SIZES,
  LEVELS,
  LIMITS,
  POINTER_SIZES,
  capacity,
  fanout,
  group,
  human,
  indexBlocks,
  locate,
  addressableBlocks,
  maxBlocks,
  pointerLimited,
  treeBlocks,
  maxBytes,
  maxBlocksWithIndex,
  normalize,
  overhead,
  pct,
  type Input,
} from './engine';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function InodeLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [active, setActive] = useState<string>(urlPreset);
  const [raw, setRaw] = useState<Input>(
    (PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input,
  );
  const input = useMemo(() => normalize(raw), [raw]);
  const set = (patch: Partial<Input>) => {
    setActive('');
    setUrlPreset(null);
    setRaw((r) => ({ ...r, ...patch }));
  };
  const p = fanout(input);
  const cap = capacity(input);
  const loc = locate(input);
  const ovh = overhead(input);
  const B = BigInt(input.blockSize);
  const pathParams = {
    i: String(loc.path[0] ?? 0),
    j: String(loc.path[1] ?? 0),
    k: String(loc.path[2] ?? 0),
  };

  const stage = (
    <div className="flex flex-col gap-4">
      <MetricGrid>
        <Metric label={t('m.fanout')} value={group(p)} />
        <Metric
          label={t('m.max')}
          value={human(maxBytes(input))}
          hint={
            pointerLimited(input)
              ? t('m.maxLimited', {
                  bytes: group(maxBytes(input)),
                  size: human(maxBlocksWithIndex(input) * B),
                })
              : `${group(maxBytes(input))} B`
          }
        />
        <Metric label={t('m.level')} value={t(`level.${loc.level}` as StringKey)} />
        <Metric
          label={t('m.reads')}
          value={loc.level === 'beyond' ? '—' : loc.reads}
          hint={t('m.readsHint')}
        />
      </MetricGrid>
      <InodeTreeSvg input={input} fanout={p} loc={loc} t={t} />
      <FormulaView
        lines={[
          {
            lhs: t('f.fanout'),
            rhs: `${t('f.fanoutRhs')} = ${input.blockSize} ÷ ${input.pointerSize} = ${group(p)}`,
          },
          { lhs: t('f.blocks'), rhs: t('f.blocksRhs') },
          {
            rhs: `${input.direct} + ${group(cap.single)} + ${group(cap.double)} + ${group(cap.triple)}`,
          },
          ...(pointerLimited(input)
            ? [
                { rhs: group(treeBlocks(input)) },
                // a sentence, not a step of the equation: no leading "="
                {
                  op: '' as const,
                  rhs: `${t('f.limit', { bits: 8 * input.pointerSize })} = ${group(addressableBlocks(input))}`,
                },
              ]
            : []),
          { rhs: group(maxBlocks(input)), result: true },
          {
            lhs: t('f.bytes'),
            rhs: `${t('f.bytesRhs')} = ${group(maxBlocks(input))} × ${group(B)}`,
          },
          { rhs: `${group(maxBytes(input))} B ≈ ${human(maxBytes(input))}`, result: true },
        ]}
      />
      <section aria-label={t('loc.title')} className="rounded-lg bg-surface-2 px-3 py-2 text-sm">
        <h3 className="label m-0 mb-1">{t('loc.title')}</h3>
        <p className="m-0 text-xs tabular-nums">
          {t('loc.block', { k: group(loc.block) })} — {t(`level.${loc.level}` as StringKey)}
        </p>
        <p className="m-0 mt-1 text-xs">
          {loc.level === 'direct'
            ? t('loc.direct', { i: group(loc.block) })
            : t(`loc.${loc.level}` as StringKey, pathParams)}
        </p>
      </section>
      {ovh && (
        <section aria-label={t('ovh.title')} className="rounded-lg bg-surface-2 px-3 py-2 text-sm">
          <h3 className="label m-0 mb-1">{t('ovh.title')}</h3>
          <p className="m-0 text-xs tabular-nums">{t('ovh.path', { k: ovh.onPath })}</p>
          <p className="m-0 mt-1 text-xs tabular-nums">
            {t('ovh.file', {
              data: group(ovh.fileBlocks),
              idx: group(ovh.fileIndex),
              pct: pct(ovh.filePct),
            })}
          </p>
          {!ovh.fits && (
            <p className="m-0 mt-1 text-xs text-warn tabular-nums">
              {t('ovh.tooBig', {
                sum: group(ovh.fileBlocks + ovh.fileIndex),
                addressable: group(addressableBlocks(input)),
                bits: 8 * input.pointerSize,
              })}
            </p>
          )}
          <p className="m-0 mt-1 text-xs text-muted tabular-nums">
            {t('ovh.rule', { p: group(p), pct: pct(100 / Number(p)) })}
          </p>
        </section>
      )}
    </div>
  );

  const inputs = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('in.preset')}
        value={active}
        onChange={(id) => {
          const pr = PRESETS.find((x) => x.id === id)!;
          setActive(id);
          setUrlPreset(id);
          setRaw(pr.input);
        }}
        scenarios={PRESETS.map((x) => ({ id: x.id, label: tl(x.label) }))}
      />
      <ScenarioTabs
        label={t('in.block')}
        value={String(input.blockSize)}
        onChange={(v) => set({ blockSize: Number(v) })}
        scenarios={BLOCK_SIZES.map((b) => ({ id: String(b), label: String(b) }))}
      />
      <ScenarioTabs
        label={t('in.pointer')}
        value={String(input.pointerSize)}
        onChange={(v) => set({ pointerSize: Number(v) })}
        scenarios={POINTER_SIZES.map((b) => ({ id: String(b), label: String(b) }))}
      />
      <NumberSlider
        label={t('in.direct')}
        value={input.direct}
        min={0}
        max={LIMITS.maxDirect}
        onChange={(direct) => set({ direct })}
      />
      <NumberSlider
        label={t('in.offset')}
        value={Math.max(1, input.offset)}
        min={1}
        max={LIMITS.maxOffset}
        log
        // a byte offset is whole: round where the slider steps, not after (Fix16 M-U19-02 class)
        integer
        onChange={(offset) => set({ offset })}
      />
    </div>
  );

  // A narrow pointer cannot name every block the tree has room for: count only reachable ones.
  const addressable = addressableBlocks(input);
  let levelStart = 0n;
  const reach = Object.fromEntries(
    LEVELS.map((l) => {
      const r = addressable <= levelStart ? 0n : addressable - levelStart;
      levelStart += cap[l];
      return [l, r < cap[l] ? r : cap[l]];
    }),
  ) as Record<(typeof LEVELS)[number], bigint>;
  const capacityPanel = (
    <div className="flex flex-col gap-2">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="text-left text-muted">
            <th className="py-1 pr-2 font-medium">{t('tbl.level')}</th>
            <th className="py-1 pr-2 font-medium">{t('tbl.blocks')}</th>
            <th className="py-1 font-medium">{t('tbl.bytes')}</th>
          </tr>
        </thead>
        <tbody>
          {LEVELS.map((l) => (
            <tr
              key={l}
              className={`border-t border-border/60 ${loc.level === l ? 'bg-accent/10 font-semibold' : ''}`}
            >
              <th scope="row" className="py-1.5 pr-2 text-left">
                {t(`level.${l}` as StringKey)}
              </th>
              <td className="py-1.5 pr-2 font-mono">
                {reach[l] === cap[l] ? group(cap[l]) : `${group(reach[l])} / ${group(cap[l])}`}
              </td>
              <td className="py-1.5 font-mono">
                {reach[l] === cap[l]
                  ? human(cap[l] * B)
                  : `${human(reach[l] * B)} / ${human(cap[l] * B)}`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {pointerLimited(input) && (
        <p className="m-0 text-xs text-muted">
          {t('tbl.note', {
            bits: 8 * input.pointerSize,
            last: group(addressable - 1n),
            data: group(maxBlocksWithIndex(input)),
            idx: group(indexBlocks(input, maxBlocksWithIndex(input))),
          })}
        </p>
      )}
    </div>
  );

  return (
    <Workbench
      stage={stage}
      panels={[
        { id: 'inputs', label: tg('panel.inputs'), content: inputs },
        { id: 'capacity', label: t('panel.capacity'), content: capacityPanel },
      ]}
    />
  );
}
