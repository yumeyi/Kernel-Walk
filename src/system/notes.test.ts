import { describe, expect, it } from 'vitest';
import { SIMPLIFIED_RE } from '@/i18n/simplified';
import { buildSystemTrace } from './engine';
import { CODE_NOTES, NOTES_ZH, localizeNote, missingNotes, tidyFullWidth } from './notes';
import { SCENARIOS } from './scenarios';

describe('scenario notes', () => {
  it('every label and plain-language note is translated or marked as code', () => {
    const missing = new Set<string>();
    for (const sc of SCENARIOS)
      for (const variant of sc.variants)
        for (const cores of [1, 2] as const)
          for (const s of buildSystemTrace(sc, { cores, variant }))
            for (const m of missingNotes(s.state)) missing.add(m);
    expect([...missing]).toEqual([]);
  });

  it('keeps translations in Traditional Chinese, without ASCII arrows', () => {
    for (const [en, zh] of Object.entries(NOTES_ZH)) {
      expect(SIMPLIFIED_RE.test(zh), `${en}: ${zh}`).toBe(false);
      expect(CODE_NOTES.has(en), `${en} is both translated and code`).toBe(false);
      expect(en, en).not.toContain('->');
    }
    for (const c of CODE_NOTES) expect(c, c).not.toContain('->');
  });

  it('translates whole labels and parenthesized notes, and leaves English alone', () => {
    expect(localizeNote('quantum expired while spinning', 'zh-TW')).toBe('自旋時用完時間配額');
    expect(localizeNote('0x6 (SYS_write = 0x1 on entry; returns 6)', 'zh-TW')).toBe(
      '0x6（進入時為 SYS_write = 0x1；回傳 6）',
    );
    expect(localizeNote('0x1 (stdout)', 'zh-TW')).toBe('0x1 (stdout)');
    expect(localizeNote('quantum expired while spinning', 'en')).toBe(
      'quantum expired while spinning',
    );
  });

  // Fix4 L-system-in-motion-08: 「nginx（容器） 的 page table」 and 「task_struct (PCBs)」 in zh-TW.
  it('drops the space next to full-width brackets in zh-TW only, and translates the PCB note', () => {
    expect(tidyFullWidth('nginx（容器） 的 page table', 'zh-TW')).toBe(
      'nginx（容器）的 page table',
    );
    expect(tidyFullWidth('P1 gcc 的 page table', 'zh-TW')).toBe('P1 gcc 的 page table');
    expect(tidyFullWidth('a (b) c', 'en')).toBe('a (b) c');
    expect(localizeNote('task_struct (PCBs)', 'zh-TW')).toBe('task_struct（PCB）');
  });
});

describe('Fix8 note translations', () => {
  it('the timer player buffer holds audio frames, not video frames', () => {
    expect(localizeNote('player audio-frame buffer', 'zh-TW')).toBe('player 的音訊訊框緩衝區');
    expect(Object.values(NOTES_ZH).join()).not.toContain('影格');
  });
});
