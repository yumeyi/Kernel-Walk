import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import meta from './meta';
import { PRESETS } from './presets';
import { strings } from './strings';
import { simulate } from './engine';
import enMessages from '@/i18n/en.json';
import zhMessages from '@/i18n/zh-TW.json';

describe('memory-barriers lesson text', () => {
  it('Fix5: expand TSO on first use', () => {
    expect(content_en).toContain('*total store order*');
    expect(content_zh).toContain('*total store order*');
  });

  it('Fix10 U05-4: the SDM reference names the revision its section number belongs to', () => {
    expect(meta.references).toContain(
      'Intel 64 and IA-32 Architectures Software Developer’s Manual, Vol. 3A, revision 080 (June 2023), §9.2 (Memory Ordering; §8.2 in earlier revisions)',
    );
  });

  it('Fix13 L-memory-barriers-01: herd7 simulates a memory model, litmus7 runs on hardware', () => {
    expect(content_en).not.toContain('`herd7` and `litmus7` explore litmus tests');
    expect(content_en).toContain(
      '`herd7` computes which outcomes a memory model allows for litmus tests like these, and `litmus7` runs them on real hardware.',
    );
    expect(content_zh).not.toContain('`herd7` 與 `litmus7` 等工具則能在真實硬體上');
    expect(content_zh).toContain(
      '`herd7` 依記憶體模型算出這類 litmus 測試允許哪些結果，`litmus7` 則在真實硬體上執行它們。',
    );
  });

  // Fix16 L-U10-01: one press writes back only the oldest store, but the button said "Drain T1’s
  // buffer" (zh 清空), the lesson said *Drain* and the zh timeline said 排空.
  it('names the write-back button for what one press does, everywhere', () => {
    expect(strings.en['cpu.drain']).toBe('Write back {who}’s oldest store');
    expect(strings['zh-TW']['cpu.drain']).toBe('寫回 {who} 最舊的一筆 store');
    expect(content_en).toContain('press *Write back* (one store per press, oldest first)');
    expect(content_zh).toContain('要按「寫回」才會到達記憶體');
    expect(zhMessages['swimlane.cell.drain']).toBe('寫回');
    expect(enMessages['swimlane.cell.drain']).toBe('write back');
    for (const k of ['n.fenceBlocked', 'n.nothing'] as const) {
      expect(strings.en[k]).not.toMatch(/drain/i);
      expect(strings['zh-TW'][k]).not.toMatch(/清空|drain/);
    }
  });

  // Fix16 L-U10-02: sequential consistency has no buffer and no write-back button.
  it('does not mention write-backs under sequential consistency', () => {
    expect(simulate([], 'sb', 'sc', false)[0]!.narration.key).toBe('n.initSc');
    expect(simulate([], 'sb', 'tso', false)[0]!.narration.key).toBe('n.init');
    for (const l of ['en', 'zh-TW'] as const) {
      expect(strings[l]['n.initSc']).not.toMatch(/drain|write.*back|寫回|清空/i);
      expect(strings[l]['verify.introSc']).not.toMatch(/drain|write-back|寫回|清空/i);
    }
  });

  // Fix16 L-U10-03: the SC preset ends before T2 waits, so its title says what the last step shows.
  it('titles the SC Peterson preset by its last step', () => {
    const p = PRESETS.find((x) => x.id === 'peterson-sc')!;
    expect(p.label.en).toBe('The same steps under sequential consistency: T1 enters, T2 cannot');
    const last = simulate(p.actions, p.scenario, p.model, p.fence).at(-1)!;
    expect(last.state.violated).toBe(false);
    expect(p.actions).toEqual(PRESETS.find((x) => x.id === 'peterson')!.actions);
  });

  // Fix16 S-U10-02: with mfence on, the SB hint no longer says 0/0 "becomes possible" alone.
  it('the SB hint with mfence says the fence rules 0/0 out', () => {
    expect(strings.en['verify.sbHintFence']).toContain('mfence rules it out again');
    expect(strings['zh-TW']['verify.sbHintFence']).toContain('mfence 又把它排除了');
  });
});
