/** Smallest font (SVG units) any diagram label uses; fixed labels are at least this size too. */
export const FIT_MIN = 10;

/**
 * Font size (px) that fits `text` into `maxWidth` SVG units, starting from `base` and never going
 * below `min`. Widths are estimated: CJK and full-width characters take 1 em, others about 0.58 em
 * (Inter), which is close enough to keep labels inside their boxes in both languages.
 */
export function fitFont(text: string, maxWidth: number, base: number, min = FIT_MIN): number {
  let ems = 0;
  for (const ch of text) {
    ems += /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]/.test(ch) ? 1 : 0.58;
  }
  if (ems === 0) return base;
  return Math.max(min, Math.min(base, Math.floor((maxWidth / ems) * 10) / 10));
}
