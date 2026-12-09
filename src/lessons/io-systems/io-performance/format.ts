/**
 * A CPU-load percentage with grouping and at most `digits` decimals. A load that is not zero but
 * too small to show at that precision reads "< 0.1%" instead of a misleading "0%".
 */
export function formatPct(v: number, digits: number, locale: string): string {
  const nf = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: digits });
  const min = 10 ** -digits;
  return v > 0 && v < min / 2 ? `< ${nf(min)}%` : `${nf(v)}%`;
}

/**
 * The sign between the shown terms of a sum and its shown total (Fix16 L-U19-03): "≈" when the
 * terms, each rounded to `digits` decimals, do not add up to the rounded total (0.8% + 0.03% +
 * 0.13% vs 0.95%). A term shown as "< 0.01%" is a bound, not a number to add, so it keeps "=".
 */
export function sumSign(parts: number[], total: number, digits: number): '=' | '≈' {
  const unit = 10 ** -digits;
  const tiny = (v: number) => v > 0 && v < unit / 2;
  if (parts.some(tiny) || tiny(total)) return '=';
  const round = (v: number) => Math.round(v / unit);
  return parts.reduce((s, v) => s + round(v), 0) === round(total) ? '=' : '≈';
}
