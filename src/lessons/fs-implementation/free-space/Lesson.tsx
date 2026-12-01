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
import { CODE, FILE } from './code';
import { LIMITS, METHODS, bitmapBytes, cost, normalize, simulate, type Method } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
const DISKS = [
  { id: '1G', bytes: 2n ** 30n, label: '1 GiB' },
  { id: '256G', bytes: 256n * 2n ** 30n, label: '256 GiB' },
  { id: '1T', bytes: 2n ** 40n, label: '1 TiB' },
  { id: '16T', bytes: 16n * 2n ** 40n, label: '16 TiB' },
];
const BLOCKS = [1024n, 4096n, 65536n];

const fmt = (n: bigint) => {
  const u = ['B', 'KiB', 'MiB', 'GiB', 'TiB'];
  let i = 0;
  let v = n;
  while (v >= 1024n && i < u.length - 1 && v % 1024n === 0n) {
    v /= 1024n;
    i++;
  }
  return `${v.toString()} ${u[i]}`;
};

export default function FreeSpaceLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [method, setMethod] = useLessonParam<Method>('method', 'bitvector', METHODS);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [presetId, setPresetId] = useState<string>(urlPreset);
  const init = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  const [n, setN] = useState(init.n);
  const [used, setUsed] = useState(init.used);
  const [disk, setDisk] = useState('1T');
  const [block, setBlock] = useState('4096');
  const input = useMemo(() => normalize({ method, used, n }), [method, used, n]);
  const trace = useMemo(() => simulate(input), [input]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;
  const costs = useMemo(() => cost(input), [input]);
  const diskBytes = DISKS.find((d) => d.id === disk)!.bytes;
  const bs = BigInt(block);
  const blocks = (diskBytes + bs - 1n) / bs;

  const inputs = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('in.preset')}
        value={presetId}
        onChange={(id) => {
          const p = PRESETS.find((x) => x.id === id)!;
          setPresetId(id);
          setUrlPreset(id);
          setUsed(p.used);
          setN(p.n);
        }}
        scenarios={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
      />
      <NumberSlider
        label={t('in.n')}
        value={input.n}
        min={1}
        max={LIMITS.maxRequest}
        onChange={(v) => {
          setPresetId('');
          setUrlPreset(null);
          setN(v);
        }}
      />
    </div>
  );

  return (
    <Workbench
      stage={
        <div className="flex flex-col gap-3">
          <ScenarioTabs
            label={t('method.label')}
            value={method}
            onChange={(m) => setMethod(m as Method)}
            scenarios={METHODS.map((m) => ({ id: m, label: t(`method.${m}` as StringKey) }))}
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
          content: <CodePanel code={CODE[method]} active={step.marks} title={FILE[method]} />,
        },
        { id: 'inputs', label: tg('panel.inputs'), content: inputs },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <div className="flex flex-col gap-2">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="py-1 pr-2 font-medium">{t('cmp.method')}</th>
                    <th className="py-1 font-medium">{t('cmp.cost')}</th>
                  </tr>
                </thead>
                <tbody>
                  {METHODS.map((m) => (
                    <tr key={m} className="border-t border-border/60">
                      <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                        {t(`method.${m}` as StringKey)}
                      </th>
                      <td className="py-1.5">
                        <span className="font-mono">{costs[m]}</span>{' '}
                        <span className="text-xs text-muted">{t(`unit.${m}` as StringKey)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="m-0 text-xs text-muted">{t('cmp.note')}</p>
            </div>
          ),
        },
        {
          id: 'size',
          label: t('panel.size'),
          content: (
            <div className="flex flex-col gap-3">
              <ScenarioTabs
                label={t('size.disk')}
                value={disk}
                onChange={setDisk}
                scenarios={DISKS.map((d) => ({ id: d.id, label: d.label }))}
              />
              <ScenarioTabs
                label={t('size.block')}
                value={block}
                onChange={setBlock}
                scenarios={BLOCKS.map((b) => ({ id: String(b), label: fmt(b) }))}
              />
              <MetricGrid>
                <Metric label={t('size.blocks')} value={blocks.toLocaleString('en-US')} />
                <Metric label={t('size.bitmap')} value={fmt(bitmapBytes(diskBytes, bs))} />
              </MetricGrid>
              <p className="m-0 text-xs text-muted">{t('size.note')}</p>
            </div>
          ),
        },
      ]}
    />
  );
}
