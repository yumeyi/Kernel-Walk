import { useCallback, useId, useMemo, useState, type ReactNode } from 'react';
import { CodePeek } from './CodePeek';
import { useConventions } from './conventionsContext';
import { CodePeekContext, PanelIdContext, type CodePeekData } from './codePeekContext';
import { InlineCode } from './InlineCode';
import { useI18n } from '@/i18n/I18nProvider';

export interface WorkbenchPanel {
  id: string;
  label: string;
  content: ReactNode;
}

interface WorkbenchProps {
  /** The visualization. */
  stage: ReactNode;
  /** Player controls (sim/step) — omitted for explorer/calc lessons. */
  controls?: ReactNode;
  /** Current step narration; announced to screen readers. Strings may use `code` and **bold**. */
  narration?: ReactNode;
  /** Transient message shown above the controls (e.g. `ActionLogNotice`). */
  notice?: ReactNode;
  /** Side panels (Code / Inputs / Metrics …) shown as tabs. */
  panels: WorkbenchPanel[];
  /** Optional id of the initially active side panel (defaults to panels[0]). */
  defaultPanel?: string;
  /** Optional controlled active side panel id. */
  activePanel?: string;
  /** Optional callback fired when the active side panel changes (enables lazy heavy panels). */
  onPanelChange?: (id: string) => void;
  /**
   * Stick the controls and narration to the bottom of the viewport on wide screens (default). Turn
   * it off for stages that are themselves taller than the viewport and must be read whole.
   */
  stickyControls?: boolean;
}

/** Standard lesson layout: stage + controls on the left, tabbed side panel on the right (stacked on mobile). */
const PIN_KEY = 'osx.pinControls';

export function Workbench({
  stage,
  controls,
  narration,
  notice,
  panels: ownPanels,
  defaultPanel,
  activePanel,
  onPanelChange,
  stickyControls = true,
}: WorkbenchProps) {
  const base = useId();
  const { t } = useI18n();
  // The lesson's model rules (conventions.<locale>.mdx) always come last, after the lesson's own tabs.
  const conventions = useConventions();
  const panels = useMemo(
    () =>
      conventions
        ? [
            ...ownPanels,
            {
              id: 'conventions',
              label: t('panel.conventions'),
              content: <div className="prose prose-panel">{conventions}</div>,
            },
          ]
        : ownPanels,
    [ownPanels, conventions, t],
  );
  const [internalActive, setInternalActive] = useState(defaultPanel ?? panels[0]?.id);
  // The sticky bar can cover the bottom of a tall stage; learners can unpin it (remembered).
  const [pinned, setPinned] = useState(() => {
    try {
      return localStorage.getItem(PIN_KEY) !== '0';
    } catch {
      return true;
    }
  });
  const togglePinned = () =>
    setPinned((p) => {
      try {
        localStorage.setItem(PIN_KEY, p ? '0' : '1');
      } catch {
        // storage may be unavailable (private mode): the choice just is not remembered
      }
      return !p;
    });
  const sticky = stickyControls && pinned;
  const active =
    activePanel !== undefined && panels.some((p) => p.id === activePanel)
      ? activePanel
      : internalActive;
  const select = (id: string) => {
    setInternalActive(id);
    onPanelChange?.(id);
  };

  // Current code lines reported by CodePanels, shown under the stage on phones (where the side
  // panel sits far below and the highlighted line is out of sight while stepping).
  const [peeks, setPeeks] = useState<ReadonlyMap<string, string>>(() => new Map());
  const report = useCallback((key: string, data: string | null) => {
    setPeeks((prev) => {
      if ((prev.get(key) ?? null) === data) return prev;
      const next = new Map(prev);
      if (data === null) next.delete(key);
      else next.set(key, data);
      return next;
    });
  }, []);
  const peekApi = useMemo(() => ({ report }), [report]);
  const peek = useMemo(() => {
    const all = [...peeks.values()].map((v) => JSON.parse(v) as CodePeekData);
    return all.find((d) => d.panel === active) ?? all[0];
  }, [peeks, active]);
  const showPanel = (id: string) => {
    select(id);
    const tab = document.getElementById(`${base}-tab-${id}`);
    tab?.scrollIntoView?.({ block: 'start' });
    tab?.focus();
  };

  return (
    <CodePeekContext.Provider value={peekApi}>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(340px,420px)] xl:grid-cols-[minmax(0,1fr)_minmax(380px,460px)]">
        <section className="card flex min-w-0 flex-col gap-3 p-3 sm:p-4">
          <div className="wb-stage min-w-0 overflow-x-auto">{stage}</div>
          {(controls || narration !== undefined) && (
            // On wide screens a tall stage would push the controls and the narration (the sentence
            // that explains the step) below the fold, so they stick to the bottom of the viewport.
            <div
              className={`flex flex-col gap-3 bg-surface ${
                sticky
                  ? 'lg:sticky lg:bottom-0 lg:z-10 lg:-mx-4 lg:-mb-4 lg:max-h-[45vh] lg:overflow-y-auto lg:rounded-b-xl lg:px-4 lg:pb-4'
                  : ''
              }`}
            >
              {controls && (
                <div className="border-t border-border pt-3">
                  {stickyControls && (
                    <button
                      type="button"
                      className="float-right hidden text-[11px] text-muted underline-offset-2 hover:underline lg:inline"
                      aria-pressed={pinned}
                      onClick={togglePinned}
                    >
                      {pinned ? '☑' : '☐'} {t('wb.pin')}
                    </button>
                  )}
                  {notice}
                  {controls}
                </div>
              )}
              {narration !== undefined && (
                <div
                  className="min-h-[3rem] rounded-lg bg-surface-2 px-3 py-2 text-sm leading-6"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {typeof narration === 'string' ? <InlineCode text={narration} /> : narration}
                </div>
              )}
              {peek && <CodePeek data={peek} onShowAll={() => showPanel(peek.panel)} />}
            </div>
          )}
        </section>
        <Tabs base={base} panels={panels} active={active} onSelect={select} />
      </div>
    </CodePeekContext.Provider>
  );
}

export function Tabs({
  base,
  panels,
  active,
  onSelect,
}: {
  base: string;
  panels: WorkbenchPanel[];
  active: string | undefined;
  onSelect: (id: string) => void;
}) {
  const current = panels.find((p) => p.id === active) ?? panels[0];
  const select = onSelect;

  // Single-panel workbenches (e.g. calculators with only Inputs) don't need a redundant tab bar.
  if (panels.length === 1 && current) {
    return (
      <aside className="card flex min-w-0 flex-col">
        <div className="border-b border-border px-3 py-2.5 sm:px-4">
          <p className="label m-0">{current.label}</p>
        </div>
        <div className="min-w-0 p-3 sm:p-4">
          <PanelIdContext.Provider value={current.id}>{current.content}</PanelIdContext.Provider>
        </div>
      </aside>
    );
  }

  return (
    <aside className="card flex min-w-0 flex-col">
      <div
        role="tablist"
        // The bottom rule is an inset shadow, so the active tab's underline can sit on it without
        // a negative margin: content 1px taller than the box made overflow-x-auto (which forces
        // overflow-y to auto) show a vertical scrollbar where scrollbars are always visible.
        className="flex gap-1 overflow-x-auto overflow-y-hidden whitespace-nowrap px-2 pt-2 shadow-[inset_0_-1px_0_rgb(var(--border))]"
      >
        {panels.map((p) => {
          const on = p.id === current?.id;
          return (
            <button
              key={p.id}
              role="tab"
              id={`${base}-tab-${p.id}`}
              aria-selected={on}
              aria-controls={`${base}-panel-${p.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => select(p.id)}
              onKeyDown={(e) => {
                const i = panels.findIndex((x) => x.id === p.id);
                let targetIndex = -1;
                if (e.key === 'ArrowRight') targetIndex = (i + 1) % panels.length;
                else if (e.key === 'ArrowLeft')
                  targetIndex = (i + panels.length - 1) % panels.length;
                else if (e.key === 'Home') targetIndex = 0;
                else if (e.key === 'End') targetIndex = panels.length - 1;
                if (targetIndex < 0) return;

                e.preventDefault();
                e.stopPropagation();
                // Stop native bubbling past React's root so global window listeners (e.g. Player) ignore tab navigation.
                e.nativeEvent.stopPropagation();
                const next = panels[targetIndex];
                if (next) {
                  select(next.id);
                  document.getElementById(`${base}-tab-${next.id}`)?.focus();
                }
              }}
              className={`shrink-0 rounded-t-md border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                on ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-text'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>
      {/* Keep inactive panels mounted (hidden) so scroll position and local state persist across tab switches. */}
      {panels.map((p) => {
        const on = p.id === current?.id;
        return (
          <div
            key={p.id}
            role="tabpanel"
            id={`${base}-panel-${p.id}`}
            aria-labelledby={`${base}-tab-${p.id}`}
            hidden={!on}
            className="min-w-0 p-3 sm:p-4"
          >
            <PanelIdContext.Provider value={p.id}>{p.content}</PanelIdContext.Provider>
          </div>
        );
      })}
    </aside>
  );
}
