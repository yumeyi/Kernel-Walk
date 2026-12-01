/** Human-readable duration for an estimate given in nanoseconds (e.g. 0.3 ns, 150 ns, 60 µs, 3 s). */
export function formatNs(ns: number): string {
  const fmt = (v: number) => (v >= 100 ? String(Math.round(v)) : String(Number(v.toPrecision(3))));
  if (ns < 1000) return `${fmt(ns)} ns`;
  if (ns < 1e6) return `${fmt(ns / 1e3)} µs`;
  if (ns < 1e9) return `${fmt(ns / 1e6)} ms`;
  return `${fmt(ns / 1e9)} s`;
}

/** Byte counts with binary units (4096 → 4 KiB). */
export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Number((n / 1024).toPrecision(3))} KiB`;
  return `${Number((n / 1024 / 1024).toPrecision(3))} MiB`;
}

/**
 * Elapsed time, with as many decimals (up to 4) as it takes to show it exactly: a 100 ns step on
 * top of 4 ms must still change the total (4.0001 ms), which three significant digits would hide.
 */
export function formatElapsed(ns: number): string {
  if (ns < 1000) return formatNs(ns);
  const [digits, name] = ns < 1e6 ? [3, 'µs'] : ns < 1e9 ? [6, 'ms'] : [9, 's'];
  const MAX = 4;
  // Integer arithmetic in units of 10^-MAX of the display unit avoids binary rounding (30.95).
  const scaled = Math.round(ns / 10 ** (digits - MAX));
  const whole = Math.floor(scaled / 10 ** MAX);
  const frac = String(scaled % 10 ** MAX)
    .padStart(MAX, '0')
    .replace(/0+$/, '');
  return `${whole}${frac ? `.${frac}` : ''} ${name}`;
}
