import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { SYSTEM_STEP_MS } from './system/timing';
import { Link, useSearchParams } from 'react-router-dom';
import { InlineCode } from '@/components/InlineCode';
import { Note } from '@/components/Note';
import { Player, type PlayerMarker } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { lessonById, lessonPath } from '@/lessons/registry';
import { localizeNote } from '@/system/notes';
import type { CompId } from '@/system/components';
import { diffStates } from '@/system/diff';
import {
  buildSystemTrace,
  initialSystemState,
  lessonsInTrace,
  type Cores,
  type Scenario,
  type SystemState,
} from '@/system/engine';
import { SCENARIO_IDS, SCENARIOS, scenarioById } from '@/system/scenarios';
import { strings, type StringKey } from '@/system/strings';
import { useWideLayout } from './layoutWidth';
import { loadProgress } from './progress';
import { KIND_COLOR } from './system/colors';
import { componentName, DEFAULT_LABEL } from './system/names';
import { NoteText } from './system/NoteText';
import { Changes } from './system/Changes';
import { MemoryPanel } from './system/MemoryPanel';
import { CpuPanel } from './system/CpuPanel';
import { ProcessPanel } from './system/ProcessPanel';
import { Stage } from './system/Stage';
import { TimePanel } from './system/TimePanel';
import { TimeScaleBar } from './system/TimeScaleBar';
import { usePageMeta } from './usePageMeta';

const CORE_OPTIONS = ['1', '2'] as const;
const DETAIL_OPTIONS = ['0', '1'] as const;
const WIDE_DETAIL_QUERY = '(min-width: 1536px)';

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return;
    setMatches(mq.matches);
    const on = (e?: MediaQueryListEvent) =>
      setMatches(typeof e?.matches === 'boolean' ? e.matches : mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, [query]);
  return matches;
}

type CompInfo = {
  tab?: 'cpu' | 'process' | 'memory';
  cpu?: number;
  lessons: string[];
};

const LABEL_INFO: Record<string, CompInfo> = {
  'lbl.tty': { lessons: ['io-interface', 'kernel-io-subsystem'] },
  'lbl.console': { lessons: ['io-interface', 'io-hardware'] },
  'lbl.kbd': { lessons: ['io-hardware', 'io-interface', 'interrupts'] },
  'lbl.proc': { tab: 'process', lessons: ['process-lifecycle', 'process-states'] },
  'lbl.fault': {
    tab: 'memory',
    lessons: ['demand-paging', 'interrupts', 'paging-translation'],
  },
  'lbl.timerIrq': {
    tab: 'cpu',
    lessons: ['timer-protection', 'interrupts', 'scheduling-basics'],
  },
  'lbl.drivers': { lessons: ['kernel-modules', 'io-hardware'] },
  'lbl.kinit': { lessons: ['boot-process', 'kernel-architectures', 'os-services'] },
  'lc.lbl.futex': {
    tab: 'process',
    lessons: ['kernel-synchronization', 'mutex-spinlock', 'race-condition'],
  },
  'np.lbl.net': { lessons: ['sockets', 'io-interface'] },
  'np.lbl.rxq': { lessons: ['sockets', 'kernel-io-subsystem'] },
  'np.lbl.nicdrv': { lessons: ['io-hardware', 'io-methods', 'sockets'] },
  'vc.lbl.seccomp': {
    tab: 'cpu',
    lessons: ['containers', 'sandboxing', 'protection-domains'],
  },
  'vc.lbl.vmm': {
    tab: 'cpu',
    lessons: ['vm-concepts', 'trap-and-emulate', 'hardware-virtualization'],
  },
  'vc.lbl.ept': {
    tab: 'memory',
    lessons: ['hardware-virtualization', 'paging-translation', 'vm-memory'],
  },
  'lbl.ram.pcb': { tab: 'process', lessons: ['process-states', 'process-lifecycle'] },
  'tm.ram.p1': { tab: 'process', lessons: ['process-states', 'context-switch'] },
  'tm.ram.p2': { tab: 'process', lessons: ['process-states', 'context-switch'] },
  'tm.ram.p3': { tab: 'process', lessons: ['process-states', 'context-switch'] },
  'lbl.ram.pt': { tab: 'memory', lessons: ['paging-translation', 'hierarchical-paging'] },
  'lbl.ram.initramfs': { tab: 'memory', lessons: ['boot-process', 'mounting'] },
  'lbl.ram.loader': { tab: 'memory', lessons: ['boot-process', 'linking-loading'] },
  'lbl.ram.shared': { tab: 'memory', lessons: ['copy-on-write', 'linking-loading'] },
  'lbl.ram.code': { tab: 'memory', lessons: ['process-memory-layout', 'demand-paging'] },
  'lbl.ram.kernel': { tab: 'memory', lessons: ['kernel-architectures', 'boot-process'] },
  'lbl.ram.ttybuf': { tab: 'memory', lessons: ['io-interface', 'kernel-io-subsystem'] },
  'lbl.ram.p1buf': { tab: 'memory', lessons: ['paging-translation', 'process-memory-layout'] },
  'lbl.ram.data': { tab: 'memory', lessons: ['paging-translation', 'process-memory-layout'] },
  'lc.ram.lock': { tab: 'memory', lessons: ['mutex-spinlock', 'shared-memory'] },
  'np.ram.rx': { tab: 'memory', lessons: ['sockets', 'io-methods'] },
  'vc.ram.guest': {
    tab: 'memory',
    lessons: ['hardware-virtualization', 'vm-memory', 'containers'],
  },
};

function compInfo(id: CompId, labelKey?: string): CompInfo {
  const key = labelKey ?? DEFAULT_LABEL[id];
  if (key && LABEL_INFO[key]) {
    const mapped = LABEL_INFO[key];
    if (id === 'ram' || id.startsWith('ram.')) return { tab: 'memory', ...mapped };
    return mapped;
  }
  if (id === 'cpu0.timer' || id === 'cpu1.timer')
    return {
      tab: 'cpu',
      cpu: id === 'cpu1.timer' ? 1 : 0,
      lessons: ['timer-protection', 'interrupts', 'scheduling-basics'],
    };
  if (id === 'cpu0')
    return { tab: 'cpu', cpu: 0, lessons: ['interrupts', 'dual-mode', 'timer-protection'] };
  if (id === 'cpu1')
    return {
      tab: 'cpu',
      cpu: 1,
      lessons: ['multiprocessor-architecture', 'multiprocessor-scheduling'],
    };
  if (id === 'cpu0.tlb' || id === 'cpu1.tlb')
    return {
      tab: 'memory',
      cpu: id.startsWith('cpu1') ? 1 : 0,
      lessons: ['tlb', 'paging-translation'],
    };
  if (id === 'cpu0.cache' || id === 'cpu1.cache')
    return {
      tab: 'memory',
      cpu: id.startsWith('cpu1') ? 1 : 0,
      lessons: ['storage-hierarchy', 'multiprocessor-architecture'],
    };
  if (id === 'ram' || id.startsWith('ram.'))
    return { tab: 'memory', lessons: ['paging-translation', 'fs-performance'] };
  if (id === 'p1' || id === 'p2' || id === 'p3')
    return {
      tab: 'process',
      lessons: ['process-states', 'process-memory-layout', 'open-file-tables'],
    };
  if (id === 'syscall') return { tab: 'cpu', lessons: ['system-call-path', 'dual-mode'] };
  if (id === 'vfs') return { lessons: ['vfs', 'fs-open-read-path'] };
  if (id === 'pcache') return { tab: 'memory', lessons: ['fs-performance', 'page-replacement'] };
  if (id === 'blk') return { lessons: ['kernel-io-subsystem', 'disk-scheduling'] };
  if (id === 'driver') return { lessons: ['io-hardware', 'kernel-modules'] };
  if (id === 'isr') return { tab: 'cpu', lessons: ['interrupts', 'io-methods'] };
  if (id === 'sched') return { tab: 'process', lessons: ['scheduling-basics', 'context-switch'] };
  if (id === 'intc') return { lessons: ['interrupts', 'io-hardware'] };
  if (id === 'keyboard' || id === 'display') return { lessons: ['io-interface', 'io-hardware'] };
  if (id === 'firmware') return { lessons: ['boot-process'] };
  if (id === 'nic') return { lessons: ['sockets', 'io-methods'] };
  if (id === 'disk')
    return { tab: 'process', lessons: ['nvm-ssd', 'io-methods', 'disk-scheduling'] };
  return { lessons: [] };
}

function isCompVisible(state: SystemState, id: CompId): boolean {
  if (id === 'p1' || id === 'p2' || id === 'p3') return state.procs[id].status !== 'absent';
  if (id === 'cpu1' || id.startsWith('cpu1.')) return state.cores > 1;
  return true;
}

/** `#/<lang>/system`: everyday operations traced through user space, kernel and hardware. */
export default function SystemPage() {
  const { tl, locale, withColon } = useI18n();
  const t = useLessonStrings(strings);
  usePageMeta(t('page.title'), t('page.intro'));

  const [, setParams] = useSearchParams();
  const [scenarioId] = useLessonParam('scenario', SCENARIO_IDS[0]!, SCENARIO_IDS);
  const scenario = scenarioById(scenarioId)!;
  const [variant] = useLessonParam('variant', scenario.variants[0]!, scenario.variants);
  const [coresParam] = useLessonParam('cores', '1', CORE_OPTIONS);
  const cores = Number(coresParam) as Cores;
  const [detailParam, setDetail] = useLessonParam('detail', '0', DETAIL_OPTIONS);
  const detail = detailParam === '1';

  const [selectedComp, setSelectedComp] = useState<CompId | null>(null);
  const [selectedCpu, setSelectedCpu] = useState<number | null>(null);
  const [prevScenarioId, setPrevScenarioId] = useState(scenario.id);
  if (prevScenarioId !== scenario.id) {
    setPrevScenarioId(scenario.id);
    setSelectedComp(null);
    setSelectedCpu(null);
  }
  const [activePanel, setActivePanel] = useState<string>('lessons');
  const isWide = useMediaQuery(WIDE_DETAIL_QUERY);
  const [preferTabs, setPreferTabs] = useState(false);
  const expanded = detail && isWide && !preferTabs;
  useWideLayout(expanded);

  const gridBase = useId();
  const [highlightedPanel, setHighlightedPanel] = useState<string | null>(null);
  const panelRefs = useRef<Record<string, HTMLElement | null>>({});
  const panelBodyRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (highlightTimer.current !== null) clearTimeout(highlightTimer.current);
    },
    [],
  );

  const highlightPanel = (id: string, focus: boolean) => {
    setHighlightedPanel(id);
    if (highlightTimer.current !== null) clearTimeout(highlightTimer.current);
    highlightTimer.current = setTimeout(() => setHighlightedPanel(null), 1200);
    if (focus) {
      const reduced =
        typeof window !== 'undefined' &&
        !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      panelRefs.current[id]?.scrollIntoView?.({
        block: 'nearest',
        behavior: reduced ? 'auto' : 'smooth',
      });
      panelBodyRefs.current[id]?.focus();
    }
  };

  const traceKey = `${scenario.id}:${variant}:${cores}`;
  const trace = useMemo(
    () => buildSystemTrace(scenario, { cores, variant }),
    [scenario, cores, variant],
  );
  const initial = useMemo(
    () => initialSystemState(scenario, { cores, variant }),
    [scenario, cores, variant],
  );
  const player = usePlayer(trace.length, trace, { baseIntervalMs: SYSTEM_STEP_MS });
  const step = trace[player.index]!;
  useStepParam(player.index, player.seek, traceKey, trace.length);
  const prevState = player.index > 0 ? trace[player.index - 1]!.state : initial;
  const changes = useMemo(() => diffStates(prevState, step.state), [prevState, step.state]);
  const maxStepNs = useMemo(() => Math.max(0, ...trace.map((s) => s.state.stepNs)), [trace]);

  const activeSelectedComp =
    selectedComp && isCompVisible(step.state, selectedComp) ? selectedComp : null;
  useEffect(() => {
    if (selectedComp && !activeSelectedComp) setSelectedComp(null);
  }, [selectedComp, activeSelectedComp]);

  const onSelectComp = (id: CompId) => {
    const deselecting = activeSelectedComp === id;
    setSelectedComp(deselecting ? null : id);
    if (deselecting) return;
    const info = compInfo(id, step.state.labels[id]);
    if (info.cpu !== undefined && info.cpu < cores) setSelectedCpu(info.cpu);
    if (detail && info.tab) {
      setActivePanel(info.tab);
      if (expanded) highlightPanel(info.tab, false);
    }
  };

  const inspected = activeSelectedComp
    ? compInfo(activeSelectedComp, step.state.labels[activeSelectedComp])
    : null;
  const tabLabel = (tab: 'cpu' | 'process' | 'memory') =>
    t(tab === 'cpu' ? 'panel.cpu' : tab === 'process' ? 'panel.process' : 'panel.memory');

  const stageNode = (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <ScenarioTabs
          label={t('control.scenario')}
          value={scenario.id}
          onChange={(id) => {
            // clicking the scenario that is already shown changes nothing
            if (id === scenario.id) return;
            setSelectedComp(null);
            setSelectedCpu(null);
            // One URL update: a variant or step of the old scenario must not carry over.
            setParams(
              (prev) => {
                const next = new URLSearchParams(prev);
                next.delete('variant');
                next.delete('step');
                if (id === SCENARIO_IDS[0]) next.delete('scenario');
                else next.set('scenario', id);
                return next;
              },
              { replace: true },
            );
          }}
          scenarios={SCENARIOS.map((s) => ({ id: s.id, label: t(s.title) }))}
        />
        {scenario.variants.length > 1 && (
          <ScenarioTabs
            label={t('control.variant')}
            value={variant}
            onChange={(v) => {
              setParams(
                (prev) => {
                  const next = new URLSearchParams(prev);
                  next.delete('step');
                  if (v === scenario.variants[0]) next.delete('variant');
                  else next.set('variant', v);
                  return next;
                },
                { replace: true },
              );
            }}
            scenarios={scenario.variants.map((v) => ({
              id: v,
              label: t(scenario.variantLabel(v)),
            }))}
          />
        )}
        <ScenarioTabs
          label={t('control.cores')}
          value={coresParam}
          onChange={(v) => {
            // CPU 1 and its parts disappear on a single core; do not keep inspecting them.
            if (v === '1') {
              if (selectedComp?.startsWith('cpu1')) setSelectedComp(null);
              if (selectedCpu === 1) setSelectedCpu(null);
            }
            setParams(
              (prev) => {
                const next = new URLSearchParams(prev);
                next.delete('step');
                if (v === CORE_OPTIONS[0]) next.delete('cores');
                else next.set('cores', v);
                return next;
              },
              { replace: true },
            );
          }}
          scenarios={CORE_OPTIONS.map((c) => ({ id: c, label: t(`cores.${c}`) }))}
        />
        <div className="flex flex-wrap items-end gap-1.5">
          <button
            type="button"
            aria-pressed={detail}
            title={t('detail.hint')}
            onClick={() => setDetail(detail ? null : '1')}
            className={`btn py-1 text-xs ${detail ? 'border-accent bg-accent/10 text-accent' : ''}`}
          >
            {t('detail.toggle')}
          </button>
          {detail && isWide && (
            <button
              type="button"
              aria-pressed={expanded}
              title={t('detail.expandHint')}
              onClick={() => setPreferTabs((v) => !v)}
              className={`btn py-1 text-xs ${expanded ? 'border-accent bg-accent/10 text-accent' : ''}`}
            >
              {t('detail.expand')}
            </button>
          )}
        </div>
      </div>
      <Caption step={step.state} t={t} />
      <TimeScaleBar stepNs={step.state.stepNs} timeNs={step.state.timeNs} maxNs={maxStepNs} t={t} />
      <Stage
        state={step.state}
        stepKey={`${traceKey}:${player.index}`}
        speed={player.speed}
        selectedComp={activeSelectedComp}
        onSelectComp={onSelectComp}
        t={t}
      />
      {activeSelectedComp && inspected ? (
        <div
          role="region"
          aria-label={t('inspect.title')}
          className="flex flex-wrap items-center gap-2 rounded-lg border border-accent/60 bg-accent/5 px-3 py-2 text-xs"
        >
          <span className="font-semibold text-text">
            {componentName(step.state, activeSelectedComp, t)}
          </span>
          {step.state.cells[activeSelectedComp] && (
            <span className="text-muted">
              ·{' '}
              {t(
                step.state.cells[activeSelectedComp]!.text,
                step.state.cells[activeSelectedComp]!.params as Record<string, string | number>,
              )}
            </span>
          )}
          {inspected.lessons.map((lid) => {
            const l = lessonById(lid);
            if (!l) return null;
            return (
              <Link
                key={lid}
                to={lessonPath(locale, l)}
                className="rounded-full border border-border bg-surface px-2 py-0.5 text-accent hover:border-accent"
              >
                {l.number} {tl(l.meta.title)}
              </Link>
            );
          })}
          {inspected.tab && (
            <button
              type="button"
              className="btn ml-auto py-0.5 text-xs"
              onClick={() => {
                if (expanded) {
                  highlightPanel(inspected.tab!, true);
                  return;
                }
                if (!detail) setDetail('1');
                setActivePanel(inspected.tab!);
              }}
            >
              {expanded
                ? t('inspect.focusPanel', { tab: tabLabel(inspected.tab) })
                : detail
                  ? t('inspect.openTab', { tab: tabLabel(inspected.tab) })
                  : t('inspect.enableDetail')}
            </button>
          )}
          <button
            type="button"
            className={`btn px-2 py-0.5 text-xs ${inspected.tab ? '' : 'ml-auto'}`}
            aria-label={t('inspect.close')}
            onClick={() => setSelectedComp(null)}
          >
            ×
          </button>
        </div>
      ) : (
        <p className="m-0 text-xs text-muted">{t('inspect.hint')}</p>
      )}
      {detail && (
        <Changes changes={changes} state={step.state} next={trace[player.index + 1]?.state} t={t} />
      )}
    </div>
  );
  // Interrupts and exceptions are the turning points of most scenarios: `[` / `]` jump between them.
  const markers = useMemo(
    () =>
      trace.flatMap((s, index): PlayerMarker[] =>
        s.state.message?.kind === 'interrupt'
          ? [
              {
                index,
                tone: 'warn',
                label: withColon(t('kind.interrupt')) + localizeNote(s.state.message.label, locale),
              },
            ]
          : [],
      ),
    [trace, t, locale, withColon],
  );
  const controlsNode = <Player player={player} markers={markers} />;
  const narrationNode = <InlineCode text={t(step.narration.key, step.narration.params)} />;
  const detailPanels = detail
    ? [
        {
          id: 'cpu',
          label: t('panel.cpu'),
          content: (
            <CpuPanel
              state={step.state}
              prev={prevState}
              selectedCpu={selectedCpu}
              onSelectCpu={setSelectedCpu}
              t={t}
            />
          ),
        },
        {
          id: 'process',
          label: t('panel.process'),
          content: <ProcessPanel state={step.state} prev={prevState} t={t} />,
        },
        {
          id: 'memory',
          label: t('panel.memory'),
          content: (
            <MemoryPanel
              state={step.state}
              prev={prevState}
              selectedCpu={selectedCpu}
              onSelectCpu={setSelectedCpu}
              resetKey={`${scenario.id}:${variant}`}
              t={t}
            />
          ),
        },
        {
          id: 'time',
          label: t('panel.time'),
          content: <TimePanel trace={trace} index={player.index} onSeek={player.seek} t={t} />,
        },
      ]
    : [];

  return (
    <div className="flex flex-col gap-6">
      <section className="max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('page.title')}</h1>
        <p className="mt-2 leading-7 text-muted">{t('page.intro')}</p>
      </section>
      {expanded ? (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-[clamp(756px,44%,1036px)_minmax(0,1fr)] items-start gap-3 min-[1800px]:gap-4">
            <section className="card sticky top-[4.5rem] flex min-w-0 flex-col gap-3 p-4">
              <div className="wb-stage min-w-0 overflow-x-auto">{stageNode}</div>
              {/* Not sticky: it would cover the hardware row of the diagram (see Workbench stickyControls). */}
              <div className="flex flex-col gap-3">
                <div className="border-t border-border pt-3">{controlsNode}</div>
                <div
                  className="min-h-[3rem] rounded-lg bg-surface-2 px-3 py-2 text-sm leading-6"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {narrationNode}
                </div>
              </div>
            </section>
            <div
              data-testid="detail-grid"
              className="grid min-w-0 grid-cols-2 gap-3 min-[1800px]:gap-4"
            >
              {detailPanels.map((p) => (
                <article
                  key={p.id}
                  ref={(el) => {
                    panelRefs.current[p.id] = el;
                  }}
                  className={`card flex h-[clamp(21rem,calc((100vh-7rem)/2),38rem)] min-w-0 flex-col overflow-hidden transition-shadow ${
                    highlightedPanel === p.id ? 'ring-2 ring-accent' : ''
                  }`}
                >
                  <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface-2/40 px-3 py-2 min-[1800px]:px-4">
                    <h2
                      id={`${gridBase}-heading-${p.id}`}
                      className="m-0 text-sm font-semibold text-text"
                    >
                      {p.label}
                    </h2>
                  </div>
                  <div
                    ref={(el) => {
                      panelBodyRefs.current[p.id] = el;
                    }}
                    tabIndex={0}
                    role="region"
                    aria-labelledby={`${gridBase}-heading-${p.id}`}
                    className="min-h-0 flex-1 overflow-y-auto p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent min-[1800px]:p-4"
                  >
                    {p.content}
                  </div>
                </article>
              ))}
            </div>
          </div>
          <aside className="card min-w-0" aria-labelledby={`${gridBase}-heading-lessons`}>
            <div className="border-b border-border bg-surface-2/40 px-4 py-2">
              <h2
                id={`${gridBase}-heading-lessons`}
                className="m-0 text-sm font-semibold text-text"
              >
                {t('panel.lessons')}
              </h2>
            </div>
            <div className="p-4">
              <LessonsPanel
                current={step.state.lessons}
                all={lessonsInTrace(trace)}
                observe={scenario.observe}
                wide
                t={t}
              />
            </div>
          </aside>
        </div>
      ) : (
        <Workbench
          // The architecture diagram is taller than a laptop screen; a sticky player would hide its
          // hardware row (and the component details under it).
          stickyControls={false}
          activePanel={activePanel}
          onPanelChange={setActivePanel}
          stage={stageNode}
          controls={controlsNode}
          narration={narrationNode}
          panels={[
            {
              id: 'lessons',
              label: t('panel.lessons'),
              content: (
                <LessonsPanel
                  current={step.state.lessons}
                  all={lessonsInTrace(trace)}
                  observe={detail ? scenario.observe : undefined}
                  t={t}
                />
              ),
            },
            ...detailPanels,
          ]}
        />
      )}
      <div className="max-w-3xl">
        <Note>
          <p>{t('page.note')}</p>
        </Note>
      </div>
    </div>
  );
}

/**
 * Keep `?step=` in sync with the player so a learner who opens a lesson and comes back lands on
 * the same step, and browser Back/Forward jumps to the matching step cleanly.
 */
function useStepParam(index: number, seek: (i: number) => void, traceKey: string, length: number) {
  const [params, setParams] = useSearchParams();
  const raw = params.get('step');
  const parsed = Number.parseInt(raw ?? '', 10);
  const rawIndex = Number.isFinite(parsed) && parsed > 0 ? parsed - 1 : 0;
  const urlIndex = Math.min(Math.max(0, length - 1), rawIndex);
  const lastUrlRaw = useRef<string | null>(raw);
  const lastTraceKey = useRef(traceKey);
  const prevIndex = useRef(index);
  const seekingToUrl = useRef(false);

  useEffect(() => {
    if (urlIndex > 0) {
      seekingToUrl.current = true;
      seek(urlIndex);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A step the scenario does not have (0, negative, not a number, a fraction) shows the nearest
  // real step: write that one back, so the address matches the screen.
  const normalized = urlIndex > 0 ? String(urlIndex + 1) : null;
  useEffect(() => {
    if (raw === null || raw === normalized || length <= 1) return;
    lastUrlRaw.current = normalized;
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (normalized) next.set('step', normalized);
        else next.delete('step');
        return next;
      },
      { replace: true },
    );
  }, [raw, normalized, length, setParams]);

  useEffect(() => {
    const traceChanged = traceKey !== lastTraceKey.current;
    if (!traceChanged && raw === lastUrlRaw.current) return;
    lastTraceKey.current = traceKey;
    lastUrlRaw.current = raw;
    if (traceChanged) {
      prevIndex.current = 0;
      if (urlIndex > 0) {
        seekingToUrl.current = true;
        seek(urlIndex);
      }
      return;
    }
    if (urlIndex !== prevIndex.current) {
      seekingToUrl.current = true;
      seek(urlIndex);
    }
  }, [raw, urlIndex, traceKey, seek]);

  useEffect(() => {
    const want = index > 0 ? String(index + 1) : null;
    if (seekingToUrl.current) {
      if (index === prevIndex.current) return;
      seekingToUrl.current = false;
      prevIndex.current = index;
      if (want === lastUrlRaw.current) return;
    } else {
      if (index === prevIndex.current) return;
      prevIndex.current = index;
    }
    lastUrlRaw.current = want;
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (next.get('step') === want) return prev;
        if (want) next.set('step', want);
        else next.delete('step');
        return next;
      },
      { replace: true },
    );
  }, [index, setParams]);
}

type T = ReturnType<typeof useLessonStrings<StringKey>>;

function Caption({
  step,
  t,
}: {
  step: ReturnType<typeof buildSystemTrace>[number]['state'];
  t: T;
}) {
  const msg = step.message;
  if (!msg) return <p className="m-0 min-h-[1.75rem] text-sm text-muted">{t('caption.none')}</p>;
  const name = (id: CompId) => componentName(step, id, t);
  return (
    <p className="m-0 flex min-h-[1.75rem] flex-wrap items-center gap-2 text-sm">
      <span
        className="rounded-full border px-2 py-0.5 text-xs font-semibold"
        style={{ borderColor: KIND_COLOR[msg.kind], color: KIND_COLOR[msg.kind] }}
      >
        {t(`kind.${msg.kind}`)}
      </span>
      <code className="rounded bg-text/[0.08] px-1.5 py-0.5 font-mono text-[13px]">
        <NoteText text={msg.label} />
      </code>
      <span className="text-muted">
        {t('caption.message', { from: name(msg.path[0]!), to: name(msg.path.at(-1)!) })}
      </span>
    </p>
  );
}

function LessonsPanel({
  current,
  all,
  observe,
  wide = false,
  t,
}: {
  current: readonly string[];
  all: readonly string[];
  observe?: Scenario['observe'];
  wide?: boolean;
  t: T;
}) {
  const { tl, locale } = useI18n();
  const visited = useMemo(() => new Set(loadProgress().visited), []);
  const now = new Set(current);
  return (
    <div
      className={
        wide
          ? observe
            ? 'grid gap-6 lg:grid-cols-3'
            : 'grid gap-6 lg:grid-cols-2'
          : 'flex flex-col gap-5'
      }
    >
      <section>
        <h2 className="label mb-2">{t('panel.step')}</h2>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {current.map((id) => {
            const l = lessonById(id);
            if (!l) return null;
            return (
              <li key={id}>
                <Link
                  to={lessonPath(locale, l)}
                  className="card block p-3 transition-colors hover:border-accent/60 hover:bg-surface-2/50"
                >
                  <span className="font-semibold">
                    <span className="mr-1.5 font-mono text-sm text-muted">{l.number}</span>
                    {tl(l.meta.title)}
                  </span>
                  <span className="mt-1 block text-sm text-muted">
                    {t(`role.${id}` as StringKey)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      <section>
        <h2 className="label mb-2">{t('panel.all', { n: all.length })}</h2>
        <ul className="m-0 flex list-none flex-col p-0">
          {all.map((id) => {
            const l = lessonById(id);
            if (!l) return null;
            return (
              <li key={id}>
                <Link
                  to={lessonPath(locale, l)}
                  className={`flex items-baseline gap-1.5 rounded-md px-2 py-1 text-sm transition-colors hover:bg-surface-2 ${
                    now.has(id) ? 'bg-accent/10 font-semibold' : ''
                  }`}
                  aria-current={now.has(id) ? 'step' : undefined}
                >
                  <span className="shrink-0 font-mono text-xs text-muted">{l.number}</span>
                  <span className="flex-1">{tl(l.meta.title)}</span>
                  {visited.has(id) && (
                    <span className="shrink-0 text-xs text-muted">{t('panel.visited')}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      {observe && (
        <section>
          <h2 className="label mb-2">{t('observe.title')}</h2>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {observe.map((o) => (
              <li key={o.cmd}>
                <code className="block whitespace-pre-wrap break-all rounded bg-text/[0.08] px-2 py-1 font-mono text-[13px]">
                  {o.cmd}
                </code>
                <span className="mt-1 block text-sm text-muted">
                  <InlineCode text={t(o.desc)} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
