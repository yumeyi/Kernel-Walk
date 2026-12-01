import { useEffect, useId, useState } from 'react';
import { itemCount, useAdjustNote } from '@/components/useAdjustNote';
import { NumberInput } from '@/components/NumberInput';
import { formatAccesses, LIMITS, normalize, parseAccesses, type Machine } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function InputsPanel({
  machine,
  onChange,
  t,
}: {
  machine: Machine;
  onChange: (m: Machine) => void;
  t: T;
}) {
  const bId = useId();
  const aId = useId();
  const [text, setText] = useState(formatAccesses(machine.accesses));
  useEffect(() => setText(formatAccesses(machine.accesses)), [machine.accesses]);
  const commit = (patch: Partial<Machine>) => onChange(normalize({ ...machine, ...patch }));
  const adjust = useAdjustNote(formatAccesses(machine.accesses));
  const apply = () => {
    const accesses = parseAccesses(text);
    adjust.check(
      itemCount(text, /[,;\n]+/) !== accesses.length,
      formatAccesses(accesses),
      formatAccesses(normalize({ ...machine, accesses }).accesses),
    );
    commit({ accesses });
  };
  // the warning belongs to the machine it was raised for: a preset switch clears it
  const [dupFor, setDupFor] = useState<Machine | null>(null);
  const dup = dupFor === machine;
  const setFrame = (f: number, slot: Machine['frames'][number]) => {
    // Refuse (instead of letting normalize silently free a frame) when the edit would duplicate a page.
    if (
      slot &&
      machine.frames.some((x, i) => i !== f && x?.pid === slot.pid && x.vpn === slot.vpn)
    ) {
      setDupFor(machine);
      return;
    }
    setDupFor(null);
    commit({ frames: machine.frames.map((x, i) => (i === f ? slot : x)) });
  };
  const freshSlot = (f: number) => {
    let vpn = 0;
    while (machine.frames.some((x, i) => i !== f && x?.pid === 1 && x.vpn === vpn)) vpn++;
    return { pid: 1, vpn };
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <label htmlFor={bId} className="text-xs text-muted">
          {t('in.buckets')}
        </label>
        <NumberInput
          id={bId}
          className="input w-16 text-center font-mono"
          value={machine.buckets}
          min={1}
          max={LIMITS.maxBuckets}
          onChange={(v) => commit({ buckets: v })}
        />
      </div>
      <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
        <legend className="label mb-1 p-0">{t('in.frames')}</legend>
        {machine.frames.map((s, f) => (
          <div key={f} className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="w-4 font-mono text-muted">{f}</span>
            <input
              type="checkbox"
              aria-label={t('in.free', { f })}
              checked={s !== null}
              onChange={(e) => setFrame(f, e.target.checked ? freshSlot(f) : null)}
            />
            {s && (
              <>
                <span className="font-mono">P</span>
                <NumberInput
                  aria-label={t('in.pid', { f })}
                  className="input w-12 px-1 text-center font-mono"
                  value={s.pid}
                  min={1}
                  max={LIMITS.maxPid}
                  onChange={(v) => setFrame(f, { ...s, pid: v })}
                />
                <NumberInput
                  aria-label={t('in.vpn', { f })}
                  className="input w-24 px-1 text-center font-mono"
                  value={s.vpn}
                  min={0}
                  max={LIMITS.maxVpn}
                  onChange={(v) => setFrame(f, { ...s, vpn: v })}
                />
              </>
            )}
          </div>
        ))}
        {dup && (
          <p role="alert" className="m-0 text-xs text-err">
            {t('in.dup')}
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            className="btn"
            disabled={machine.frames.length >= LIMITS.maxFrames}
            onClick={() => commit({ frames: [...machine.frames, null] })}
          >
            {t('in.addFrame')}
          </button>
          <button
            type="button"
            className="btn"
            disabled={machine.frames.length <= LIMITS.minFrames}
            onClick={() => commit({ frames: machine.frames.slice(0, -1) })}
          >
            {t('in.removeFrame')}
          </button>
        </div>
      </fieldset>
      <div className="flex flex-col gap-1">
        <label htmlFor={aId} className="text-xs text-muted">
          {t('in.accesses')}
        </label>
        <div className="flex gap-2">
          <input
            id={aId}
            className="input min-w-0 flex-1 font-mono"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={apply}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) apply();
            }}
          />
          <button type="button" className="btn" onClick={apply}>
            {t('in.apply')}
          </button>
        </div>
        {adjust.note}
      </div>
    </div>
  );
}
