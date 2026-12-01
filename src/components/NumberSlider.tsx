import { useEffect, useId, useRef, useState } from 'react';
import { normalizeNumberText } from './numberText';

const STEPS = 1000;

interface NumberSliderProps {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  /** Logarithmic slider (for values spanning orders of magnitude). */
  log?: boolean;
  /** Step for the number box and linear slider. */
  step?: number;
  /** Round typed values to whole numbers (counts such as tasks or cores). */
  integer?: boolean;
  unit?: string;
  hint?: string;
}

/** Slider + number box bound to one value, clamped to [min, max]. Used by calculator lessons. */
export function NumberSlider({
  label,
  value,
  onChange,
  min,
  max,
  log = false,
  step = 1,
  integer = false,
  unit,
  hint,
}: NumberSliderProps) {
  const id = useId();
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  // After blur/Enter, show the value the parent actually kept: it may round or clamp the typed
  // number back to the value it already had (a count typed as 2.3 stays 2), which the effect above
  // would not notice. Same approach as NumberInput.
  const [commits, setCommits] = useState(0);
  const valueRef = useRef(value);
  valueRef.current = value;
  useEffect(() => {
    if (commits > 0) setText(String(valueRef.current));
  }, [commits]);

  const clamp = (v: number) => Math.max(min, Math.min(max, integer ? Math.round(v) : v));
  const safeMin = log ? Math.max(min, 1e-12) : min;
  const safeMax = log ? Math.max(max, safeMin * 10) : max;
  const toPos = (v: number) => {
    if (!log) return v;
    const clamped = Math.max(safeMin, Math.min(safeMax, v));
    return Math.round(
      ((Math.log(clamped) - Math.log(safeMin)) / (Math.log(safeMax) - Math.log(safeMin))) * STEPS,
    );
  };
  const fromPos = (p: number) => {
    if (!log) return p;
    // The ends are exact, so a max like 1024 or 65536 is reachable despite the rounding below.
    if (p <= 0) return min;
    if (p >= STEPS) return max;
    const raw = safeMin * Math.pow(safeMax / safeMin, p / STEPS);
    // Snap log values to 3 significant digits so the number box stays readable.
    return clamp(Number(raw.toPrecision(3)));
  };

  const commit = (raw: string) => {
    const s = normalizeNumberText(raw);
    const v = Number(s);
    // Leaving the box without changing the value (Tab passing through) is not an edit: lessons
    // treat every onChange as one and drop their preset.
    if (s !== '' && Number.isFinite(v) && clamp(v) !== value) {
      onChange(clamp(v));
    }
    // Always re-sync the text box with the kept value, even when it did not change (an
    // out-of-range "5" when min=value=10, or a fraction the parent rounds away).
    setCommits((c) => c + 1);
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-xs text-muted">
          {label}
        </label>
        <span className="flex items-center gap-1">
          <input
            aria-label={label}
            className="input w-28 py-0.5 text-right font-mono"
            inputMode="decimal"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={(e) => commit(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && commit((e.target as HTMLInputElement).value)}
          />
          {unit && <span className="min-w-8 whitespace-nowrap text-xs text-muted">{unit}</span>}
        </span>
      </div>
      <input
        id={id}
        type="range"
        className="w-full accent-[rgb(var(--accent))]"
        min={log ? 0 : min}
        max={log ? STEPS : max}
        step={log ? 1 : step}
        value={toPos(value)}
        onChange={(e) => {
          const pos = Number(e.target.value);
          let next = fromPos(pos);
          // A log scale packs several positions into one whole number near its low end (1–55 of
          // 1–1024 all round back to themselves), so an arrow key would never leave the value.
          // Move to the neighbouring whole number in the direction of the step instead.
          if (log && integer && next === value && pos !== toPos(value)) {
            next = clamp(value + Math.sign(pos - toPos(value)));
          }
          if (next !== value) onChange(next);
        }}
        aria-valuetext={`${value}${unit ? ` ${unit}` : ''}`}
      />
      {hint && <p className="m-0 text-xs text-muted">{hint}</p>}
    </div>
  );
}
