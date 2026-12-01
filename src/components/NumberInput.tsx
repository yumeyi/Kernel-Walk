import { useEffect, useRef, useState } from 'react';
import { normalizeNumberText } from './numberText';

interface NumberInputProps {
  id?: string;
  'aria-label'?: string;
  value: number;
  min: number;
  max: number;
  /** Round to integer before committing (default: true). */
  integer?: boolean;
  onChange: (v: number) => void;
  className?: string;
  disabled?: boolean;
}

/**
 * Buffered numeric input that lets users clear and retype freely without snapping back to `min`
 * on every keystroke. Clamps and commits on blur or Enter (or immediately on valid in-range input).
 */
export function NumberInput({
  id,
  'aria-label': ariaLabel,
  value,
  min,
  max,
  integer = true,
  onChange,
  className = 'input font-mono',
  disabled,
}: NumberInputProps) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  // After blur/Enter, show the value the parent actually kept: it may refuse an edit (for example a
  // duplicate entry) and leave `value` unchanged, which the effect above would not notice.
  const [commits, setCommits] = useState(0);
  const valueRef = useRef(value);
  valueRef.current = value;
  useEffect(() => {
    if (commits > 0) setText(String(valueRef.current));
  }, [commits]);

  // Text that is not exactly the value in use (out of range, a fraction in an integer field …).
  const typed = normalizeNumberText(text);
  const pending = typed !== '' && Number(typed) !== value;

  const clamp = (v: number) => {
    const n = integer ? Math.round(v) : v;
    return Math.max(min, Math.min(max, n));
  };

  const commit = (raw: string) => {
    const trimmed = normalizeNumberText(raw);
    const v = Number(trimmed);
    if (trimmed !== '' && Number.isFinite(v)) {
      const next = clamp(v);
      // Leaving the box without changing the value (Tab passing through) is not an edit: lessons
      // treat every onChange as one and drop their preset or action log.
      if (next !== value) onChange(next);
      setText(String(next));
      setCommits((n) => n + 1);
    } else {
      setText(String(value));
    }
  };

  return (
    <input
      id={id}
      aria-label={ariaLabel}
      type="text"
      inputMode={integer ? 'numeric' : 'decimal'}
      className={className}
      disabled={disabled}
      value={text}
      aria-invalid={pending || undefined}
      onChange={(e) => {
        const nextText = e.target.value;
        setText(nextText);
        // Live-update when the user types a valid in-range number so spinners/presets feel immediate,
        // while still allowing empty or intermediate values until blur/Enter.
        const trimmed = normalizeNumberText(nextText);
        // Integer fields apply only whole numbers live: "5.4" would otherwise show 5.4 while 5 is
        // used. Such text stays pending (marked below) and is rounded on blur/Enter.
        const live = integer ? /^-?\d+$/ : /^-?\d+(?:\.\d+)?$/;
        if (trimmed !== '' && live.test(trimmed)) {
          const v = Number(trimmed);
          if (Number.isFinite(v) && v >= min && v <= max && v !== value) onChange(v);
        }
      }}
      onBlur={(e) => commit(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit((e.target as HTMLInputElement).value);
      }}
    />
  );
}
