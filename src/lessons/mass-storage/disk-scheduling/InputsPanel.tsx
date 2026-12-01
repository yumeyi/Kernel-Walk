import { useEffect, useId, useState } from 'react';
import { NumberInput } from '@/components/NumberInput';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { LIMITS, normalize, type DiskInput, type Direction } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

function parseList(text: string): number[] {
  return text
    .split(/[\s,;]+/)
    .filter((s) => s !== '')
    .map(Number)
    .filter((n) => Number.isFinite(n));
}

export function InputsPanel({
  input,
  onChange,
  t,
}: {
  input: DiskInput;
  onChange: (i: DiskInput) => void;
  t: T;
}) {
  const headId = useId();
  const cylId = useId();
  const reqId = useId();
  // i18n-ok: input text (the field parses comma-separated numbers)
  const [text, setText] = useState(input.requests.join(', '));
  // Re-sync the buffer when the input changes from outside (preset buttons).
  // i18n-ok: input text
  useEffect(() => setText(input.requests.join(', ')), [input.requests]);

  // The input produced by a commit that had to move a value into the disk, so the note shows only
  // while that input is in use (shrinking the disk or typing 500 or -3 would otherwise go unnoticed).
  const [clampedTo, setClampedTo] = useState<DiskInput | null>(null);
  const apply = (raw: DiskInput) => {
    const next = normalize(raw);
    const moved = next.head !== raw.head || next.requests.some((r, i) => r !== raw.requests[i]);
    setClampedTo(moved ? next : null);
    onChange(next);
  };
  const commit = (patch: Partial<DiskInput>) => apply({ ...input, ...patch });
  // The list that was cut to the limit, so the note shows only while that list is in use.
  const [cutList, setCutList] = useState<readonly number[] | null>(null);
  const commitText = () => {
    const list = parseList(text);
    setCutList(
      list.length > LIMITS.maxRequests ? normalize({ ...input, requests: list }).requests : null,
    );
    apply({ ...input, requests: list });
  };
  const cut = cutList !== null && cutList.join() === input.requests.join();
  const clamped =
    clampedTo !== null &&
    clampedTo.head === input.head &&
    clampedTo.cylinders === input.cylinders &&
    clampedTo.requests.join() === input.requests.join();

  return (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('in.direction')}
        value={input.direction}
        onChange={(d) => commit({ direction: d as Direction })}
        scenarios={[
          { id: 'up', label: t('in.up') },
          { id: 'down', label: t('in.down') },
        ]}
      />
      <p className="m-0 text-xs text-muted">{t('in.directionHint')}</p>
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1">
          <label htmlFor={headId} className="text-xs text-muted">
            {t('in.head')}
          </label>
          <NumberInput
            id={headId}
            value={input.head}
            min={0}
            max={input.cylinders - 1}
            onChange={(v) => commit({ head: v })}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={cylId} className="text-xs text-muted">
            {t('in.cylinders')}
          </label>
          <NumberInput
            id={cylId}
            value={input.cylinders}
            min={LIMITS.minCylinders}
            max={LIMITS.maxCylinders}
            onChange={(v) => commit({ cylinders: v })}
          />
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={reqId} className="text-xs text-muted">
          {t('in.requests')}
        </label>
        <div className="flex gap-2">
          <input
            id={reqId}
            className="input min-w-0 flex-1 font-mono"
            value={text}
            inputMode="numeric"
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
        {cut && (
          <p role="status" className="m-0 text-xs text-warn">
            {t('in.truncated')}
          </p>
        )}
        {clamped && !cut && (
          <p role="status" className="m-0 text-xs text-warn">
            {t('in.clamped', { max: input.cylinders - 1 })}
          </p>
        )}
      </div>
    </div>
  );
}
