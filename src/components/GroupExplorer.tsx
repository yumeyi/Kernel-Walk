import { useEffect } from 'react';
import { InlineCode } from './InlineCode';
import { RowDiagram, type RowItem } from './RowDiagram';
import { ScenarioTabs } from './ScenarioTabs';

export interface ExplorerItem extends RowItem {
  group: string;
  /** Labeled detail paragraphs shown when the box is selected. */
  details: { label: string; text: string }[];
}

/**
 * Stage for explorer lessons whose content is a few groups of selectable boxes (layers, services,
 * system types…): group tabs, a RowDiagram, and an aria-live detail card. Pass localized strings.
 */
export function GroupExplorer({
  groupLabel,
  groups,
  group,
  onGroup,
  items,
  selected,
  onSelect,
  diagramLabel,
  hint,
}: {
  groupLabel: string;
  groups: { id: string; label: string }[];
  group: string;
  onGroup: (id: string) => void;
  items: ExplorerItem[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  diagramLabel: string;
  hint: string;
}) {
  const shown = items.filter((i) => i.group === group);
  const item = shown.find((i) => i.id === selected) ?? null;
  const sel = item?.id ?? null;
  // An id from a stale link or another view selects nothing: drop it from the URL too, so the
  // address shows what is on screen (Fix16 C2, L-U00-03). A tab switch that sets the view and the
  // selection in one event is one navigation (`useLessonParam` batches), so it is not caught here.
  // A passive effect, not a layout one: on mount a child's layout effect runs before the router's
  // navigate() is ready in the lesson, and the update would be dropped.
  const stale = selected !== null && item === null;
  useEffect(() => {
    if (stale) onSelect(null);
  }, [stale, onSelect]);
  return (
    <div className="flex flex-col gap-3">
      {groups.length > 1 && (
        <ScenarioTabs
          label={groupLabel}
          value={group}
          onChange={(g) => {
            onGroup(g);
            onSelect(null);
          }}
          scenarios={groups}
          // a second click on the view that is on must not clear the selection
          ignoreActive
        />
      )}
      <div className="overflow-x-auto">
        <RowDiagram
          label={diagramLabel}
          selected={sel}
          onSelect={(id) => onSelect(sel === id ? null : id)}
          items={shown}
        />
      </div>
      <div
        className="min-h-[8rem] rounded-lg bg-surface-2 px-4 py-3 text-sm leading-6"
        aria-live="polite"
      >
        {item ? (
          <>
            <p className="m-0 text-base font-semibold">{item.label}</p>
            <dl className="m-0 mt-2 grid gap-1.5">
              {item.details.map((d) => (
                <div key={d.label}>
                  <dt className="text-xs font-semibold text-muted">{d.label}</dt>
                  <dd className="m-0">
                    <InlineCode text={d.text} />
                  </dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <p className="m-0 text-muted">{hint}</p>
        )}
      </div>
    </div>
  );
}
