import { useI18n } from '@/i18n/I18nProvider';

/**
 * Compact horizontal preset strip rendered directly on the stage so learners can
 * switch canonical textbook scenarios without hunting inside side tabs.
 */
export function PresetStrip({
  label,
  items,
  active,
  onSelect,
}: {
  label: string;
  items: readonly { id: string; label: string }[];
  active?: string | null;
  onSelect: (id: string) => void;
}) {
  const { t } = useI18n();
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted">{`${label}${t('punct.colon').trimEnd()}`}</span>
      {items.map((item) => {
        const on = active === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={on}
            onClick={() => onSelect(item.id)}
            className={`rounded-full border px-2.5 py-0.5 transition-colors ${
              on
                ? 'border-accent bg-accent/10 font-semibold text-accent'
                : 'border-border bg-surface text-muted hover:border-accent hover:text-text'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
