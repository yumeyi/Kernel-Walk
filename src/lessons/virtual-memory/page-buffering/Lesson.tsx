import { useEffect, useId, useMemo, useState } from 'react';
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
  LIMITS,
  MODES,
  compare,
  formatRefs,
  metrics,
  normalize,
  parseRefsDetailed,
  simulate,
  type BufferInput,
  type Mode,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function PageBufferingLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const refsId = useId();
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  // The mode is a lesson parameter of its own: switching it keeps the selected example (and the
  // example never decides the mode), so “load X and switch to plain” works and the link is shareable.
  const [mode, setMode] = useLessonParam<Mode>('mode', 'pool', MODES);
  const [presetId, setPresetId] = useState<string>(urlPreset);
  const [input, setInput] = useState<BufferInput>(() =>
    structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input),
  );
  const [panel, setPanel] = useState('code');
  const norm = useMemo(() => normalize({ ...input, mode }), [input, mode]);
  const trace = useMemo(() => simulate(norm), [norm]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const now = useMemo(() => metrics(trace.slice(0, player.index + 1)), [trace, player.index]);
  const rows = useMemo(() => (panel === 'compare' ? compare(norm) : null), [panel, norm]);

  const edit = (next: BufferInput) => {
    setPresetId('');
    setUrlPreset(null);
    setInput(next);
  };
  const formatted = formatRefs(norm.refs);
  const [text, setText] = useState(formatted);
  useEffect(() => setText(formatted), [formatted]);
  // Rejected tokens are tied to the refs they produced, so the notice disappears once the refs
  // change some other way (preset, URL, a later valid entry).
  const [rejected, setRejected] = useState<{ forRefs: string; tokens: string[] } | null>(null);
  const shownRejected = rejected && rejected.forRefs === formatted ? rejected.tokens : [];
  // like the rejected tokens, the “only the first N” notice belongs to the refs it was shown for
  const [cutFor, setCutFor] = useState<string | null>(null);
  const apply = () => {
    const parsed = parseRefsDetailed(text);
    const refs = normalize({ ...norm, refs: parsed.refs }).refs;
    setRejected(
      parsed.rejected.length > 0 ? { forRefs: formatRefs(refs), tokens: parsed.rejected } : null,
    );
    setCutFor(parsed.refs.length > LIMITS.maxRefs ? formatRefs(refs) : null);
    if (formatRefs(refs) === formatted) {
      setText(formatted);
      return;
    }
    edit({ ...norm, refs });
  };

  return (
    <Workbench
      onPanelChange={setPanel}
      stage={
        <div className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <ScenarioTabs
              label={t('mode.label')}
              value={norm.mode}
              onChange={(m) => setMode(m as Mode)}
              scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
            />
            <ScenarioTabs
              label={t('preset.label')}
              value={presetId}
              onChange={(id) => {
                const p = PRESETS.find((x) => x.id === id)!;
                setPresetId(id);
                setUrlPreset(id);
                setInput(structuredClone(p.input));
                setRejected(null); // the notices belong to the refs typed before this preset
                setCutFor(null);
              }}
              scenarios={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
            />
          </div>
          <Stage state={step.state} pool={norm.mode === 'pool' ? norm.pool : 0} t={t} />
          <MetricGrid>
            <Metric label={t('m.hard')} value={now.hardFaults} />
            <Metric label={t('m.soft')} value={now.softFaults} />
            <Metric label={t('m.wait')} value={now.wait} />
            <Metric label={t('m.sync')} value={`${now.syncWrites} / ${now.writes}`} />
          </MetricGrid>
        </div>
      }
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="fault.c" />,
        },
        {
          id: 'inputs',
          label: tg('panel.inputs'),
          content: (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor={refsId} className="text-xs text-muted">
                  {t('in.refs', { max: LIMITS.maxRefs })}
                </label>
                <div className="flex gap-2">
                  <input
                    id={refsId}
                    className="input min-w-0 flex-1 font-mono"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onBlur={apply}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing) apply();
                    }}
                  />
                  <button type="button" className="btn" onClick={apply}>
                    {t('in.apply')}
                  </button>
                </div>
                {shownRejected.length > 0 && (
                  <p className="m-0 text-xs text-warn" role="status">
                    {t('in.rejected', { max: LIMITS.maxPage, list: shownRejected.join(' ') })}
                  </p>
                )}
                {cutFor !== null && cutFor === formatted && (
                  <p className="m-0 text-xs text-warn" role="status">
                    {t('in.truncated', { max: LIMITS.maxRefs })}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <label className="flex flex-col gap-1 text-xs text-muted">
                  {t('in.frames', { min: LIMITS.minFrames, max: LIMITS.maxFrames })}
                  <NumberInput
                    className="input text-center font-mono"
                    value={norm.frames}
                    min={LIMITS.minFrames}
                    max={LIMITS.maxFrames}
                    onChange={(v) => edit({ ...norm, frames: v })}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs text-muted">
                  {t('in.pool')}
                  <NumberInput
                    className="input text-center font-mono"
                    value={norm.pool}
                    min={0}
                    max={norm.frames - 1}
                    disabled={norm.mode !== 'pool'}
                    onChange={(v) => edit({ ...norm, pool: v })}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs text-muted">
                  {t('in.prefetch', { max: Math.min(LIMITS.maxPrefetch, norm.frames - 1) })}
                  <NumberInput
                    className="input text-center font-mono"
                    value={norm.prefetch}
                    min={0}
                    max={Math.min(LIMITS.maxPrefetch, norm.frames - 1)}
                    onChange={(v) => edit({ ...norm, prefetch: v })}
                  />
                </label>
              </div>
            </div>
          ),
        },
        {
          id: 'metrics',
          label: tg('panel.metrics'),
          content: (
            <MetricGrid>
              <Metric label={t('m.reads')} value={now.reads} />
              <Metric label={t('m.writes')} value={now.writes} />
              <Metric label={t('m.used')} value={now.prefetchUsed} />
              <Metric label={t('m.wasted')} value={now.prefetchWasted} />
              <Metric label={t('m.pending')} value={now.prefetchPending} />
            </MetricGrid>
          ),
        },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: rows ? (
            <table className="w-full border-collapse text-xs">
              <caption className="sr-only">{t('cmp.title')}</caption>
              <thead>
                <tr className="text-left text-muted">
                  <th className="py-0.5 pr-2 font-medium">
                    <span className="sr-only">{t('cmp.config')}</span>
                  </th>
                  <th className="px-1 text-right font-medium">{t('m.hard')}</th>
                  <th className="px-1 text-right font-medium">{t('m.soft')}</th>
                  <th className="px-1 text-right font-medium">{t('m.wait')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-border/60">
                    <th scope="row" className="py-0.5 pr-2 text-left font-medium">
                      {t(`cmp.${r.id}` as StringKey)}
                      {/* the settings this row really used (0 inputs are replaced so the row means something) */}
                      {r.id !== 'plain' && (
                        <span className="block text-[11px] font-normal text-muted">
                          {[
                            r.input.mode === 'pool' ? t('cmp.poolN', { n: r.input.pool }) : '',
                            r.input.prefetch > 0 ? t('cmp.prefetchN', { n: r.input.prefetch }) : '',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      )}
                    </th>
                    <td className="px-1 text-right font-mono">{r.metrics.hardFaults}</td>
                    <td className="px-1 text-right font-mono">{r.metrics.softFaults}</td>
                    <td className="px-1 text-right font-mono">{r.metrics.wait}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null,
        },
      ]}
    />
  );
}
