export interface Scenario {
  id: string;
  label: string;
}

/**
 * Scenario picker for walkthrough lessons (and view switchers in explorers). Uses toggle buttons
 * rather than radio inputs so ←/→ keep stepping the player after a click.
 * Changing scenario should reset the player (new trace).
 *
 * A click on the tab that is already on calls `onChange` again: preset pickers use that to reload
 * a preset after its inputs were edited. Pass `ignoreActive` where the tabs pick a setting and
 * `onChange` reloads or clears a run the user built (an action log, a selection): a second click on
 * the tab that is on must not wipe it (M-U11-01).
 */
export function ScenarioTabs({
  scenarios,
  value,
  onChange,
  label,
  ignoreActive = false,
}: {
  scenarios: Scenario[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  /** A click on the tab that is already on does nothing. */
  ignoreActive?: boolean;
}) {
  return (
    <div role="group" aria-label={label}>
      <p className="label mb-1.5" aria-hidden="true">
        {label}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {scenarios.map((s) => {
          const on = s.id === value;
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={on}
              onClick={() => {
                if (!on || !ignoreActive) onChange(s.id);
              }}
              className={`btn py-1 text-xs ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
            >
              {s.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
