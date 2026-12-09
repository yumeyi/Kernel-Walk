import conv_en from './conventions.en.mdx?raw';
import conv_zh from './conventions.zh-TW.mdx?raw';
import { strings as smStrings } from './strings';
import content_en from './content.en.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_zh from './content.zh-TW.mdx?raw';

describe('shared-memory lesson text', () => {
  it('Fix5: 阻塞 as a verb is glossed block, not blocking', () => {
    expect(content_zh).toContain('消費者，或希望緩衝區滿或空時阻塞（block）而不是自旋，');
    expect(content_zh).not.toContain('消費者，或希望緩衝區滿或空時阻塞（blocking）而不是自旋，');
  });

  it('Fix5: the ring buffers are single-producer, single-consumer', () => {
    expect(content_en).toContain('single-consumer (SPSC)');
  });
  it('Fix10 L-x3-04: “address spaces” links to the Address Spaces lesson by its title', () => {
    expect(content_en).toContain(
      '<LessonLink id="address-spaces">Address Spaces and the MMU</LessonLink>',
    );
    expect(content_zh).toContain('<LessonLink id="address-spaces">位址空間與 MMU</LessonLink>');
  });

  it('Fix11 L: conventions name the designs as the screen does, not `in/out` / `count` mode', () => {
    const en = smStrings.en as Record<string, string>;
    const zh = smStrings['zh-TW'] as Record<string, string>;
    expect(en['mode.inout']!.startsWith('in / out only')).toBe(true);
    expect(en['mode.count']!.startsWith('with a shared counter')).toBe(true);
    expect(zh['mode.inout']!.startsWith('只用 in／out')).toBe(true);
    expect(zh['mode.count']!.startsWith('加共享計數器')).toBe(true);
    expect(conv_en).toContain('the “in / out only” design');
    expect(conv_en).toContain('the “with a shared counter” design');
    expect(conv_en).not.toContain('`count` mode');
    expect(conv_zh).toContain('「只用 in／out」設計');
    expect(conv_zh).toContain('「加共享計數器」設計');
    expect(conv_zh).not.toContain('count 模式');
  });
  it('Fix16 L-U04-09: both conventions state SPSC, FIFO, one completed step per action, no races or spinning', () => {
    for (const [c, words] of [
      [
        conv_en,
        [
          'single-producer, single-consumer',
          'first-in, first-out',
          'spin-waiting',
          'to tell full from empty',
        ],
      ],
      [
        conv_zh,
        [
          '單一生產者、單一消費者',
          '先進先出',
          '自旋等待',
          '區分「滿」與「空」',
          '一次完成的 produce 或 consume',
        ],
      ],
    ] as const)
      for (const w of words) expect(c).toContain(w);
  });
});
