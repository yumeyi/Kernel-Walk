/**
 * A CPU-load percentage with grouping and at most `digits` decimals. A load that is not zero but
 * too small to show at that precision reads "< 0.1%" instead of a misleading "0%".
 */
export function formatPct(v: number, digits: number, locale: string): string {
  const nf = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: digits });
  const min = 10 ** -digits;
  return v > 0 && v < min / 2 ? `< ${nf(min)}%` : `${nf(v)}%`;
}
