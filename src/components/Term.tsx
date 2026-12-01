import { useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { GLOSSARY, glossaryZhLabel } from '@/i18n/glossary';

/**
 * Renders a standardized glossary term from `src/i18n/glossary.ts`.
 * Set `first` on the first occurrence in a zh-TW lesson to append the English term in parentheses,
 * e.g. `<Term id="deadlock" first />` → "死結（deadlock）". For terms that stay English in zh-TW
 * the entry's `zhGloss` is appended instead: `<Term id="page-fault" first />` → "page fault（分頁錯誤）".
 * Set `cap` to capitalize the first Latin letter (start of an English sentence or a zh-TW label).
 * Set `also` (with `first`) to add an abbreviation to the same parentheses instead of a second pair:
 * `<Term id="dma" first also="DMA" />` → "直接記憶體存取（direct memory access，DMA）".
 */
export function Term({
  id,
  first = false,
  cap = false,
  also,
}: {
  id: string;
  first?: boolean;
  cap?: boolean;
  also?: string;
}) {
  const { locale, tl } = useI18n();
  const entry = GLOSSARY[id];
  const [open, setOpen] = useState(false);
  const tipId = useId();
  const wrapRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  // Horizontal shift that keeps the centered desktop tooltip inside the viewport.
  const [shift, setShift] = useState(0);

  useLayoutEffect(() => {
    if (!open) {
      setShift(0);
      return;
    }
    const el = tipRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const margin = 8;
    const right = document.documentElement.clientWidth - margin;
    setShift((s) => {
      const left = r.left - s;
      const width = r.width;
      if (left < margin) return margin - left;
      if (left + width > right) return right - (left + width);
      return 0;
    });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!entry) return <span>{id}</span>;

  const text = entry[locale];
  const term = cap && /^[a-z]/.test(text) ? text[0]!.toUpperCase() + text.slice(1) : text;
  // Nothing to append if the entry has its own parenthetical note, or stays English without a gloss.
  const note = entry.zhGloss ?? (text === entry.en ? '' : entry.en);
  const inside = [note, also].filter(Boolean).join('，');
  const label =
    locale === 'zh-TW' && first && inside && !term.includes('（') ? `${term}（${inside}）` : term;

  const def = entry.definition ? tl(entry.definition) : '';
  if (!def) return <span>{label}</span>;

  const onBlur = (e: FocusEvent<HTMLSpanElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
  };

  // Use a button + floating tooltip (phrasing-only children so it stays valid inside MDX <p>)
  // so touch and keyboard users can read the definition just like mouse hover.
  return (
    <span ref={wrapRef} className="relative inline" onBlur={onBlur}>
      <button
        type="button"
        title={def}
        aria-expanded={open}
        aria-describedby={open ? tipId : undefined}
        onClick={() => setOpen((v) => !v)}
        style={{ font: 'inherit' }}
        className="inline cursor-help border-0 bg-transparent p-0 text-left text-inherit underline decoration-muted decoration-dotted underline-offset-4 hover:text-accent"
      >
        {label}
      </button>
      {open && (
        <span
          id={tipId}
          ref={tipRef}
          role="tooltip"
          style={shift ? { marginLeft: shift } : undefined}
          className="fixed bottom-4 left-4 right-4 z-40 rounded-lg border border-border bg-surface px-3 py-2 text-left font-sans text-xs font-normal not-italic leading-5 text-text shadow-lg sm:absolute sm:bottom-full sm:left-1/2 sm:right-auto sm:mb-1.5 sm:w-64 sm:max-w-[min(18rem,85vw)] sm:-translate-x-1/2"
        >
          <span className="mb-0.5 block font-semibold text-text">
            {entry.en} · {glossaryZhLabel(entry)}
          </span>
          <span className="block text-muted">{def}</span>
        </span>
      )}
    </span>
  );
}
