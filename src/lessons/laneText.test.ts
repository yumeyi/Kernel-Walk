import { describe, expect, it } from 'vitest';
import type { LaneCell } from '@/components/laneTable';

// a lane table maps narration keys to cells; a lesson may also map them to its own string keys
const lanes = import.meta.glob<Record<string, LaneCell | string | null>>('./*/*/lane.ts', {
  import: 'LANE',
  eager: true,
});
const sources = import.meta.glob<string>('./*/*/code.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/**
 * Swimlane cells are shown as-is in both languages, so a literal `text` cell must be code the
 * lesson's listing uses (a variable such as `head`) or an acronym (`CAS✓`, `ABA`). Words such as
 * done, wait or put go through a site-wide `swimlane.cell.*` message so zh-TW pages translate them
 * (L-classic-problems-05: bounded-buffer and semaphores showed prod, put, blk, done in zh-TW).
 */
describe('swimlane cells are translated unless they are code', () => {
  it.each(Object.keys(lanes))('%s', (path) => {
    const code = sources[path.replace(/lane\.ts$/, 'code.ts')] ?? '';
    for (const [key, cell] of Object.entries(lanes[path]!)) {
      // lesson string keys (or null) are translated by the lesson itself
      if (typeof cell !== 'object' || cell === null || !('text' in cell)) continue;
      const word = cell.text.replace(/[✓✗!]+$/, '');
      const acronym = /^[A-Z]{2,}$/.test(word);
      const identifier = /^[a-z_]\w*$/.test(word) && new RegExp(`\\b${word}\\b`).test(code);
      expect(acronym || identifier, `${key}: ${cell.text}`).toBe(true);
    }
  });
});
