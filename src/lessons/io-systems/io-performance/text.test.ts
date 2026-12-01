import content_en from './content.en.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_zh from './content.zh-TW.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';

describe('io-performance lesson text', () => {
  it('Fix5: zh-TW names the chunk size B', () => {
    expect(content_zh).toContain('（chunk size）`B`');
  });

  it('Fix7: a read()+write() block costs two system calls, as the engine charges 4 mode switches', () => {
    expect(content_en).toContain('two system calls (`read()` and `write()`, 4 mode switches)');
    expect(content_zh).toContain('兩次系統呼叫（`read()` 與 `write()`，共 4 次模式切換）');
  });
  it('Fix9: a CPU copy also covers kernel-to-kernel copies (sendfile, mmap + write)', () => {
    expect(content_en).toContain(
      'or from one kernel buffer to another (page cache → socket buffer)',
    );
    expect(content_zh).toContain('還是從一個核心緩衝區到另一個（page cache → socket 緩衝）');
  });

  it('Fix10 L-io-performance-01: no claim that devices outpace memory buses', () => {
    expect(content_en).not.toContain('outpace memory buses');
    expect(content_en).toContain('often saturate a CPU core');
  });
  it('Fix10 L-io-performance-02: zh conventions name RSS and NAPI as en does', () => {
    expect(conventions_zh).toContain('RSS（receive-side scaling）');
    expect(conventions_zh).toContain('NAPI（New API）');
  });
});
