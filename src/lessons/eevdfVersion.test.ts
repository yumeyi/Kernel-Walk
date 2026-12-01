import { describe, expect, it } from 'vitest';

const mdx = import.meta.glob<string>(['./*/*/{content,conventions}.*.mdx', '!./_templates/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

describe('EEVDF tree order is dated', () => {
  // EEVDF replaced CFS in Linux 6.6, but its red-black tree was keyed by vruntime (with a
  // min-deadline augmentation) until 6.8 (commit 2227a957e1d5) switched it to the virtual deadline.
  it('a paragraph saying the EEVDF tree is ordered by deadline names 6.8', () => {
    const bad: string[] = [];
    for (const [path, text] of Object.entries(mdx)) {
      for (const para of text.split('\n')) {
        if (!/EEVDF/.test(para)) continue;
        const orders = /ordered by|sorted by|keyed by|依[^，。]*排序/.test(para);
        const byDeadline = /deadline|截止時間/.test(para);
        if (orders && byDeadline && !/6\.8/.test(para)) bad.push(`${path}: ${para.slice(0, 80)}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
