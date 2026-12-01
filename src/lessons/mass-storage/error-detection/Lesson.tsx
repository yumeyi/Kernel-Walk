import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { crcCode, hammingCode, parityCode } from './code';
import {
  MAX_FLIPS,
  MODES,
  POLYS,
  codewordLength,
  normalize,
  simulate,
  type CodeInput,
  type Mode,
  type Poly,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
const CODE = { parity: parityCode, crc: crcCode, hamming: hammingCode } as const;
const FILE = { parity: 'parity.c', crc: 'crc.c', hamming: 'hamming.c' } as const;
const DEFAULT: Record<Mode, CodeInput> = {
  parity: PRESETS[0]!.input,
  crc: PRESETS[2]!.input,
  hamming: PRESETS[4]!.input,
};

export default function ErrorDetectionLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  // The code, polynomial and SEC-DED choices are URL parameters (the data and flipped bits are
  // free input and are not). A URL with them but no preset starts from that code's defaults.
  const [urlMode, setUrlMode] = useLessonParam<'' | Mode>('mode', '', ['', ...MODES]);
  const [urlPoly, setUrlPoly] = useLessonParam<'' | Poly>('poly', '', ['', ...POLYS]);
  const [urlSecded, setUrlSecded] = useLessonParam('secded', '', ['', 'on', 'off']);
  const [presetId, setPresetId] = useState<string>(urlMode ? '' : urlPreset);
  const [input, setInput] = useState<CodeInput>(() => {
    const preset = PRESETS.find((p) => p.id === urlPreset);
    if (preset && !urlMode) return structuredClone(preset.input);
    const base = urlMode ? DEFAULT[urlMode] : PRESETS[0]!.input;
    return {
      ...structuredClone(base),
      poly: urlPoly || base.poly,
      secded: urlSecded ? urlSecded === 'on' : base.secded,
    };
  });
  const norm = useMemo(() => normalize(input), [input]);
  const trace = useMemo(() => simulate(norm), [norm]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;
  const full = trace.at(-1)!.state;

  const custom = (next: CodeInput) => {
    const n = normalize(next);
    setPresetId('');
    setUrlPreset(null);
    setUrlMode(n.mode);
    setUrlPoly(n.mode === 'crc' ? n.poly : null);
    setUrlSecded(n.mode === 'hamming' ? (n.secded ? 'on' : 'off') : null);
    setInput(n);
  };
  const toggle = (list: number[], i: number) =>
    list.includes(i) ? list.filter((x) => x !== i) : [...list, i];

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('mode.group')}
        value={norm.mode}
        onChange={(m) =>
          custom({
            ...DEFAULT[m as Mode],
            data:
              norm.data.length === (m === 'hamming' ? 4 : 8) ? norm.data : DEFAULT[m as Mode].data,
            flips: [],
          })
        }
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
      />
      <ScenarioTabs
        label={t('preset.label')}
        value={presetId}
        onChange={(id) => {
          const p = PRESETS.find((x) => x.id === id)!;
          setPresetId(id);
          setUrlPreset(id);
          setUrlMode(null);
          setUrlPoly(null);
          setUrlSecded(null);
          setInput(structuredClone(p.input));
        }}
        scenarios={PRESETS.filter((p) => p.input.mode === norm.mode).map((p) => ({
          id: p.id,
          label: tl(p.label),
        }))}
      />
      {norm.mode === 'crc' && (
        <ScenarioTabs
          label={t('in.poly')}
          value={norm.poly}
          onChange={(p) => custom({ ...norm, poly: p as Poly, flips: [] })}
          scenarios={POLYS.map((p) => ({ id: p, label: t(`poly.${p}` as StringKey) }))}
        />
      )}
      {norm.mode === 'hamming' && (
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={norm.secded}
            onChange={(e) => custom({ ...norm, secded: e.target.checked, flips: [] })}
          />
          <span>{t('in.secded')}</span>
        </label>
      )}
      <Stage
        state={step.state}
        layout={{ length: codewordLength(norm), labels: full.labels, sent: full.sent }}
        dataBits={norm.data}
        flips={norm.flips}
        full={norm.flips.length >= MAX_FLIPS}
        t={t}
        onToggleData={(i) =>
          custom({
            ...norm,
            data:
              norm.data.slice(0, i) + (norm.data[i] === '1' ? '0' : '1') + norm.data.slice(i + 1),
          })
        }
        onToggleFlip={(i) => {
          if (!norm.flips.includes(i) && norm.flips.length >= MAX_FLIPS) return;
          custom({ ...norm, flips: toggle(norm.flips, i) });
        }}
      />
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
          content: <CodePanel code={CODE[norm.mode]} active={step.marks} title={FILE[norm.mode]} />,
        },
      ]}
    />
  );
}
