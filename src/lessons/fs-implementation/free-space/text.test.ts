import { describe, expect, it } from 'vitest';
import conventionsEn from './conventions.en.mdx?raw';
import conventionsZh from './conventions.zh-TW.mdx?raw';
import { CODE } from './code';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { LIMITS } from './engine';
import ssdMeta from '../../mass-storage/nvm-ssd/meta';

describe('free-space lesson text', () => {
  it('Fix6: conventions state the bit-vector polarity, which textbooks differ on', () => {
    expect(conventionsEn).toContain('The bit vector uses 1 = used and 0 = free');
    expect(conventionsZh).toContain('位元向量以 1 表示已使用、0 表示空閒');
  });

  it('Fix7: freegroup.c stops at the -1 sentinel of a short last group, as the engine does', () => {
    const src = CODE.grouping.code;
    expect(src).toContain('cur.addr[count] >= 0');
    expect(src).not.toContain('left = G - 1');
  });

  it('Fix10 L-free-space-01: the group size is G, defined as the engine and code use it', () => {
    expect(LIMITS.group).toBe(4);
    expect(content_en).toContain(`addresses of *G* other free blocks (here *G* = ${LIMITS.group})`);
    expect(content_zh).toContain(`另外 *G* 個空閒區塊的位址（本模擬 *G* = ${LIMITS.group}）`);
  });
  it("Fix10 L-x3-04: the nvm-ssd link text is that lesson's title", () => {
    expect(content_en).toContain(`<LessonLink id="nvm-ssd">${ssdMeta.title.en}</LessonLink>`);
    expect(content_zh).toContain(`<LessonLink id="nvm-ssd">${ssdMeta.title['zh-TW']}</LessonLink>`);
  });

  it('Fix14 L-free-space-01: Btrfs extent tree records allocated extents, a free-space tree the holes', () => {
    expect(content_en).not.toContain('track free space in extent trees');
    expect(content_en).toContain('a separate free-space tree indexes the holes between them');
    expect(content_zh).not.toContain('用 extent 樹或空間映射（space map）追蹤空閒空間');
    expect(content_zh).toContain('另有一棵空閒空間樹記錄它們之間的空洞');
  });
});
