import fix8_content_en from './content.en.mdx?raw';
import fix8_content_zh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('semaphores lesson text', () => {
  it('Fix5: 阻塞 as a verb is glossed block, not blocking', () => {
    expect(content_zh).toContain('並**阻塞**（block）它');
    expect(content_zh).not.toContain('並**阻塞**（blocking）它');
  });

  it('Fix7: labels do not call the binary semaphore a mutex (the pitfall says it is not one)', () => {
    const labels = [
      strings.en['scenario.mutex'],
      strings['zh-TW']['scenario.mutex'],
      ...PRESETS.flatMap((p) => [p.label.en, p.label['zh-TW']]),
    ];
    for (const l of labels) expect(l).not.toMatch(/\bmutex\b|互斥鎖/);
    expect(content_en).toContain(`*${strings.en['scenario.mutex']}*`);
    expect(content_zh).toContain(`「${strings['zh-TW']['scenario.mutex']}」`);
  });
  it('Fix8: explain RAII', () => {
    expect(fix8_content_en).toContain(
      'and RAII lock guards (resource acquisition is initialization: an object that unlocks when it goes out of scope) avoid these mistakes.',
    );
    expect(fix8_content_zh).toContain(
      '與 RAII 鎖（resource acquisition is initialization：離開作用域時自動解鎖的物件）等較高階的工具',
    );
  });
});
