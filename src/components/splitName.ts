// Shared by the box diagrams of the storage-management, swap-space and vm-case-studies lessons.

/** Rough text width in px at the box font size: CJK and full-width characters are about 1 em wide. */
export function textWidth(s: string): number {
  let w = 0;
  for (const ch of s) w += /[\u2e80-\uffff]/.test(ch) ? 13 : 7.4;
  return w;
}

/**
 * Wraps a long box title onto two balanced lines. Breaks only at a space or just before an opening
 * bracket; CJK-only text may break anywhere between two characters; never inside an ASCII word.
 */
export function splitName(name: string): string[] {
  if (textWidth(name) <= 150) return [name];
  const breaks: number[] = [];
  for (let i = 1; i < name.length; i++) {
    const c = name[i]!;
    const prev = name[i - 1]!;
    if (c === ' ' || /[（(]/.test(c)) breaks.push(i);
    else if (/[\u2e80-\uffff]/.test(c) && /[\u2e80-\uffff]/.test(prev)) breaks.push(i);
  }
  if (breaks.length === 0) return [name];
  const mid = name.length / 2;
  const at = breaks.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a));
  return [name.slice(0, at).trimEnd(), name.slice(at).trimStart()];
}
