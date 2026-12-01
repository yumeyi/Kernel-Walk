import { createRng } from '@/engine/rng';

/** FNV-1a hash; stable seed from text. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/**
 * Deterministic display order for `count` options, seeded by the (English) prompt so it is the same
 * on every render and in both languages. Data keeps `answer` as the original index; only display is permuted.
 */
export function optionOrder(seedText: string, count: number): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  const rng = createRng(hash(seedText));
  for (let i = count - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order;
}
