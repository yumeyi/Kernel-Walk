/** Fixed process palette: P(n) always uses --p(n). Indices are 0-based. */
export function procFill(index: number): string {
  return `rgb(var(--p${(index % 8) + 1}))`;
}

// Only p1 (0,114,178 → 5.19:1) and p8 (107,114,128 → 4.83:1) pass WCAG AA with white text;
// p2–p7 all pass >= 4.5:1 with dark text (--ink-on-light).
const WHITE_INK = new Set([0, 7]);

export function procInk(index: number): string {
  return WHITE_INK.has(index % 8) ? 'rgb(var(--ink-on-dark))' : 'rgb(var(--ink-on-light))';
}
