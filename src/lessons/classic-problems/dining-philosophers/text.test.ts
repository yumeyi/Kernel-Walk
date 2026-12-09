import lessonSource from './Lesson.tsx?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import meta from './meta';

describe('dining-philosophers lesson text', () => {
  it('Fix10 U06-1: 1965 was the tape-drive exam problem; the philosophers came later (1971 manuscript)', () => {
    expect(content_en).not.toContain('Dijkstra posed this puzzle in 1965');
    expect(content_en).toContain('computers competing for tape drives');
    expect(content_en).toContain('own 1971 manuscript');
    expect(content_zh).toContain('爭用磁帶機');
    expect(content_zh).toContain('1971 年的手稿');
    expect(meta.references.join()).toContain('EWD 310');
  });
});

// Fix16 L-U11-V-01: timeline cells were English literals ('RW!', 'R', 'W', 'ERR', 'LAP!') on the zh
// page too; every cell goes through tg('swimlane.cell.*').
describe('interleaving timeline cells are localized', () => {
  it('passes no literal cell text to ThreadSwimlane', () => {
    const events = lessonSource.slice(lessonSource.indexOf('events={'));
    const label = events.slice(events.indexOf('label:'), events.indexOf('tone:'));
    expect(label).toContain("tg('swimlane.cell.");
    // what is left after the localized cells and the state comparisons must hold no string
    const rest = label.replace(/tg\('swimlane\.cell\.[a-z]+'\)|=== '[a-zA-Z]+'/g, '');
    expect(rest).not.toContain("'");
  });
});
