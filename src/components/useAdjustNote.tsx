import { useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';

/** Number of non-empty items when `text` is split by `sep`. */
export const itemCount = (text: string, sep: RegExp) =>
  text.split(sep).filter((x) => x.trim() !== '').length;

const canon = (s: string) =>
  s
    .split(/[\s,;]+/)
    .filter(Boolean)
    .join(' ');

/**
 * Typed lists (addresses, references, operations …) are parsed and normalized: out-of-range values
 * are clamped, unknown tokens dropped, long lists cut. Rewriting the field silently is confusing,
 * so `check(dropped, parsed, normalized)` remembers whether the text had to change, and `note` shows a short
 * message while the field still holds that normalized value (a preset or other edit clears it).
 */
export function useAdjustNote(current: string) {
  const { t } = useI18n();
  const [applied, setApplied] = useState<{ norm: string; adjusted: boolean } | null>(null);
  /**
   * `dropped`: some typed items could not be used (unparsable or beyond the list limit);
   * `parsed` / `normalized`: what was understood and what the simulator keeps, formatted alike.
   */
  const check = (dropped: boolean, parsed: string, normalized: string) =>
    setApplied((prev) => {
      const norm = canon(normalized);
      const adjusted = dropped || canon(parsed) !== norm;
      // Applying the already normalized text again (the Apply button right after the field's own
      // blur applied it) is no new edit: keep the note (L-U16-05).
      return !adjusted && prev?.adjusted && prev.norm === norm ? prev : { norm, adjusted };
    });
  const show = applied !== null && applied.adjusted && applied.norm === canon(current);
  const note = show ? (
    <p role="status" className="m-0 text-xs text-warn">
      {t('input.adjusted')}
    </p>
  ) : null;
  return { note, check };
}
