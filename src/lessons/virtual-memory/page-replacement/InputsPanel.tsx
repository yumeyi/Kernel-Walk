import { useEffect, useId, useState } from 'react';
import { NumberInput } from '@/components/NumberInput';
import { formatRefs, LIMITS, parseRefsDetailed, type PageInput } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function InputsPanel({
  input,
  onChange,
  t,
}: {
  input: PageInput;
  onChange: (i: PageInput) => void;
  t: T;
}) {
  const framesId = useId();
  const refsId = useId();
  const [text, setText] = useState(formatRefs(input.refs));
  // Remember which reference string the rejected tokens belong to, so the notice disappears
  // once the refs change some other way (preset, URL, a later valid entry).
  const [rejected, setRejected] = useState<{ forRefs: string; tokens: string[] } | null>(null);
  // the reference string that was cut to the limit, while it is still the one in use
  const [cutFor, setCutFor] = useState<string | null>(null);
  useEffect(() => setText(formatRefs(input.refs)), [input.refs]);
  const commitText = () => {
    const parsed = parseRefsDetailed(text);
    const refs = parsed.refs.slice(0, LIMITS.maxRefs);
    setCutFor(parsed.refs.length > LIMITS.maxRefs ? formatRefs(refs) : null);
    setRejected(
      parsed.rejected.length > 0 ? { forRefs: formatRefs(refs), tokens: parsed.rejected } : null,
    );
    onChange({ ...input, refs });
  };
  const shownRejected =
    rejected && rejected.forRefs === formatRefs(input.refs) ? rejected.tokens : [];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor={framesId} className="text-xs text-muted">
          {t('in.frames')}
        </label>
        <NumberInput
          id={framesId}
          value={input.frames}
          min={LIMITS.minFrames}
          max={LIMITS.maxFrames}
          onChange={(v) => onChange({ ...input, frames: v })}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={refsId} className="text-xs text-muted">
          {t('in.refs')}
        </label>
        <div className="flex gap-2">
          <input
            id={refsId}
            className="input min-w-0 flex-1 font-mono"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={commitText}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) commitText();
            }}
          />
          <button type="button" className="btn" onClick={commitText}>
            {t('in.apply')}
          </button>
        </div>
        {cutFor !== null && cutFor === formatRefs(input.refs) && (
          <p className="m-0 text-xs text-warn" role="status">
            {t('in.truncated')}
          </p>
        )}
        {shownRejected.length > 0 && (
          <p className="m-0 text-xs text-warn" role="status">
            {t('in.rejected', { max: LIMITS.maxPage, list: shownRejected.join(' ') })}
          </p>
        )}
      </div>
    </div>
  );
}
