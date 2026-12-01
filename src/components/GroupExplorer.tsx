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
        />
      )}
      <div className="overflow-x-auto">
        <RowDiagram
          label={diagramLabel}
          selected={selected}
          onSelect={(id) => onSelect(selected === id ? null : id)}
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
