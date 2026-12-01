import type { ReactNode } from 'react';

export function MetricGrid({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-2 gap-2">{children}</dl>;
}

/**
 * A labelled value. `hint` is shown under the value rather than as a hover tooltip, so touch and
 * keyboard users can read it too.
 */
export function Metric({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface-2 px-3 py-2">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-lg font-semibold tabular-nums">{value}</dd>
      {hint && <dd className="m-0 mt-0.5 text-[11px] leading-snug text-muted">{hint}</dd>}
    </div>
  );
}
