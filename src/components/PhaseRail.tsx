export interface PhaseRailItem {
  id: string;
  label: string;
}

/**
 * The stages of a procedure as one horizontal path on the stage itself: the current stage is
 * filled, visited stages are checked, and each stage can be clicked to jump to it.
 */
export function PhaseRail({
  items,
  active,
  completed,
  onSelect,
  label,
}: {
  items: PhaseRailItem[];
  active: string | null;
  completed: ReadonlySet<string>;
  onSelect?: (id: string) => void;
  label: string;
}) {
  return (
    <nav aria-label={label}>
      <ol className="m-0 flex list-none flex-wrap items-center gap-x-1 gap-y-1.5 p-0 text-xs">
        {items.map((item, i) => {
          const now = item.id === active;
          const done = !now && completed.has(item.id);
          const tone = now
            ? 'border-accent bg-accent font-semibold text-white dark:text-bg'
            : done
              ? 'border-ok/60 text-text'
              : 'border-border text-muted';
          const body = (
            <>
              {done && (
                <span className="text-ok" aria-hidden="true">
                  ✓{' '}
                </span>
              )}
              {item.label}
            </>
          );
          return (
            <li key={item.id} className="flex items-center gap-1">
              {i > 0 && (
                <span className="text-muted" aria-hidden="true">
                  →
                </span>
              )}
              {onSelect ? (
                <button
                  type="button"
                  className={`rounded-full border px-2 py-0.5 transition-colors hover:border-accent ${tone}`}
                  aria-current={now ? 'step' : undefined}
                  onClick={() => onSelect(item.id)}
                >
                  {body}
                </button>
              ) : (
                <span
                  className={`inline-block rounded-full border px-2 py-0.5 ${tone}`}
                  aria-current={now ? 'step' : undefined}
                >
                  {body}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
