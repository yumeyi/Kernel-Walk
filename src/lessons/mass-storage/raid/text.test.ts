import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { DISK_RANGE, parityOf } from './engine';
import { strings } from './strings';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import quiz from './quiz';

describe('raid lesson text', () => {
  it('Fix5: minimum number of disks per level', () => {
    expect(content_en).toContain('Minimum disks');
  });

  it('Fix7: conventions give the GF(16) rule for Q, matching the engine', () => {
    // 2⁰·1 ⊕ 2¹·1 ⊕ 2²·1 = 1 ⊕ 2 ⊕ 4 = 7; 2³·3 = 8·3 = 24 mod x⁴+x+1 = 0b1011 = 11
    expect(parityOf('raid6', [1, 1, 1]).q).toBe(7);
    expect(parityOf('raid6', [0, 0, 0, 3]).q).toBe(11);
    for (const text of [conventions_en, conventions_zh]) expect(text).toContain('x⁴ + x + 1');
  });
  it('Fix8: conventions give the disk-count choices, including why RAID 0 starts at 3', () => {
    expect(DISK_RANGE).toEqual({
      raid0: [3, 4, 5, 6],
      raid1: [2],
      raid5: [3, 4, 5, 6],
      raid6: [4, 5, 6],
      raid10: [4, 6],
    });
    expect(conventions_en).toContain(
      '3–6 for RAID 0, 2 for RAID 1, 3–6 for RAID 5, 4–6 for RAID 6 and 4 or 6 for RAID 10',
    );
    expect(conventions_zh).toContain('RAID 0 用 2 顆就能運作，模擬器從 3 顆起跳');
  });
  it('Fix8: zh says 備援 for redundancy throughout the lesson', () => {
    expect(JSON.stringify(strings['zh-TW'])).not.toContain('冗餘');
  });

  it('Fix10 L-raid-01: both locales call the RAID 6 Q block a Reed–Solomon code', () => {
    expect(content_en).toContain('a Reed–Solomon code');
    expect(content_zh).toContain('Reed–Solomon 碼');
  });
  it('Fix10 L-gap-04: availability and mirrored-pair MTTDL numbers, with the independence caveat', () => {
    const mttdl = (mttf: number, mttr: number) => (mttf * mttf) / (2 * mttr);
    // the lesson's example: MTTF 100,000 h, MTTR 10 h
    expect(100_000 / 100_010).toBeCloseTo(0.9999, 4);
    expect(mttdl(100_000, 10)).toBe(5e8);
    expect(Math.round(5e8 / 8766 / 1000)).toBe(57);
    for (const text of [content_en, content_zh]) {
      expect(text).toContain('MTTF / (MTTF + MTTR)');
      expect(text).toContain('100,000 / 100,010 ≈ 99.99%');
      expect(text).toContain('MTTF² / (2 · MTTR)');
      expect(text).toContain('100,000² / 20 = 5 × 10⁸');
      expect(text).toContain('57,000');
    }
    expect(content_en).toContain('if failures are independent and MTTR ≪ MTTF');
    expect(content_en).toContain('optimistic');
    expect(content_zh).toContain('假設故障彼此獨立');
    expect(content_zh).toContain('偏樂觀');
    // the quiz: MTTF 50,000 h, MTTR 25 h → 50 million hours
    const q = quiz.find((x) => x.kind === 'number' && x.prompt.en.includes('MTTDL'));
    expect(q?.kind === 'number' && q.answer).toBe(mttdl(50_000, 25) / 1e6);
    expect(Math.round(mttdl(50_000, 25) / 8766 / 100) * 100).toBe(5700);
  });

  it('Fix11 Gap: the RAID 5/6 write hole and how arrays close it', () => {
    expect(content_en).toContain('read-modify-write opens the **write hole**');
    expect(content_en).toContain('like ZFS RAID-Z, by never updating a stripe in place');
    expect(content_zh).toContain('讀取—修改—寫入會留下**寫入洞**（write hole）');
    expect(content_zh).toContain('像 ZFS 的 RAID-Z 那樣永遠不原地更新條帶');
  });
});
