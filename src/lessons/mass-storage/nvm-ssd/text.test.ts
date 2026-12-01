import { describe, expect, it } from 'vitest';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { LOGICAL, PHYSICAL } from './engine';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { strings } from './strings';

describe('nvm-ssd lesson text', () => {
  it('Fix9: conventions state which capacity the over-provisioning percentage is taken of', () => {
    expect(((PHYSICAL - LOGICAL) / PHYSICAL) * 100).toBe(25);
    expect(Math.round(((PHYSICAL - LOGICAL) / LOGICAL) * 100)).toBe(33);
    expect(conventions_en).toContain('25% of the physical flash, or 33% of the logical capacity');
    expect(conventions_zh).toContain('占實體容量的 25%');
    expect(conventions_zh).toContain('以邏輯容量為分母則是 33%');
  });
  it('Fix9: NVMe, QLC and SLC are explained at their first use', () => {
    const first = (text: string, word: string) =>
      text.slice(text.indexOf(word), text.indexOf(word) + 40);
    expect(first(content_en, 'NVMe')).toContain('NVMe (Non-Volatile Memory Express)');
    expect(first(content_zh, 'NVMe')).toContain('NVMe（Non-Volatile Memory Express）');
    const key = Object.keys(strings.en).find((k) =>
      strings.en[k as keyof typeof strings.en].includes('QLC'),
    )!;
    expect(strings.en[key as keyof typeof strings.en]).toContain('QLC, four bits per cell');
    expect(strings['zh-TW'][key as keyof typeof strings.en]).toContain('QLC（每個單元存 4 位元）');
  });

  it('Fix13 L-nvm-ssd-01: SLC is rated about 100,000 P/E cycles, QLC about a thousand or fewer', () => {
    expect(strings.en['step.erase']).toContain('about a thousand or fewer for QLC');
    expect(strings.en['step.erase']).toContain('about 100,000 for SLC');
    expect(strings.en['step.erase']).not.toContain('tens of thousands');
    expect(strings['zh-TW']['step.erase']).toContain('約一千次或更少');
    expect(strings['zh-TW']['step.erase']).toContain('約十萬次');
  });
  it('Fix14 M-disk-scheduling-01 (L-X3-02): the default scheduler depends on the hardware queue count', () => {
    expect(content_en).toContain('depends on the number of hardware queues, not on the medium');
    expect(content_en).toContain(
      'mq-deadline for single-queue devices such as SSDs attached through SATA (Serial Advanced Technology Attachment)',
    );
    expect(content_en).not.toContain('`none` or a simple scheduler');
    expect(content_zh).toContain('Linux 的預設排程器依硬體佇列數而定，不看媒體');
    expect(content_zh).not.toContain('使用 `none` 或簡單的排程器');
  });
});
