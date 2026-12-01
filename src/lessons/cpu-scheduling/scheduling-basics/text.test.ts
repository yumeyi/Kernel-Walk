import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import quiz from './quiz?raw';

describe('scheduling-basics lesson text', () => {
  it('Fix5: 阻塞 as a verb is glossed block, not blocking', () => {
    expect(content_zh).toContain('U 代價很小，因為它很快又會阻塞（block），I/O 裝');
    expect(content_zh).not.toContain('U 代價很小，因為它很快又會阻塞（blocking），I/O 裝');
    expect(quiz).toContain('uler）只有在執行中的行程阻塞（block）或終止時才被');
    expect(quiz).not.toContain('uler）只有在執行中的行程阻塞（blocking）或終止時才被');
  });

  it('Fix10 L-scheduling-basics-01: the preemption models are dated (lazy 6.13; full/lazy only since 7.0)', () => {
    expect(content_en).toContain(
      'none, voluntary, full, or lazy (since 6.13). Since 7.0, architectures that support lazy',
    );
    expect(content_en).not.toContain('build option (none, voluntary or full)');
    expect(content_zh).toContain(
      '7.0 起，支援 lazy 的架構（x86、arm64、RISC-V 等）只剩 full 與 lazy，預設為 lazy。',
    );
    expect(content_zh).not.toContain('編譯選項（none、voluntary 或 full）');
  });
});
