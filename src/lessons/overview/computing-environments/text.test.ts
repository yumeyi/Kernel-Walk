import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { ITEMS } from './model';

describe('computing-environments lesson text', () => {
  it('Fix9: RTOS is expanded at its first use', () => {
    expect(content_en).toContain('real-time operating systems (RTOSes)');
    expect(content_zh).toContain('即時作業系統（real-time operating system，RTOS）');
  });

  it('Fix10 L-x3-04: the link to system-evolution uses its title', () => {
    expect(content_en).toContain(
      '<LessonLink id="system-evolution">From Batch to Time-Sharing</LessonLink>',
    );
    expect(content_zh).toContain('<LessonLink id="system-evolution">從批次到分時</LessonLink>');
  });

  it('Fix14 U01 doubt 1: a central index is a hybrid P2P design, not "no fixed servers"', () => {
    const p2p = ITEMS.find((i) => i.id === 'p2p')!;
    expect(p2p.what.en).not.toContain('No fixed servers');
    expect(p2p.what.en).toContain('a central index such as a tracker in hybrid designs');
    expect(p2p.what['zh-TW']).toContain('混合式設計中的中央索引');
    expect(p2p.tradeoff.en).toContain('no single point of failure in its pure form');
    expect(p2p.tradeoff['zh-TW']).toContain('純粹形式下沒有單點失效');
  });
});
