import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { code } from './code';

describe('kernel-modules lesson text', () => {
  it('Fix11 Gap: eBPF as the verified middle ground between modules and user space', () => {
    expect(content_en).toContain('**eBPF** (originally the extended Berkeley Packet Filter)');
    expect(content_en).toContain('since Linux 6.12 (`sched_ext`)');
    expect(content_zh).toContain('**eBPF**（原名 extended Berkeley Packet Filter）');
    expect(content_zh).toContain('自 Linux 6.12 起（`sched_ext`）');
  });

  it('Fix13 L-kernel-modules-01: only a license that is not GPL-compatible taints the kernel', () => {
    expect(content_en).toContain('whose license is not GPL-compatible (proprietary) **taints**');
    expect(content_zh).toContain('授權與 GPL 不相容（專有）的模組會**污染**');
    expect(content_en).not.toContain('non-GPL licensing');
    expect(content_zh).not.toContain('非 GPL 授權');
    expect(code.code).toContain('non-GPL-compatible modules cannot use GPL-only symbols');
  });

  it('Fix14 L-kernel-modules-01: out-of-tree and unsigned modules also taint the kernel', () => {
    expect(content_en).toContain('Loading any out-of-tree module');
    expect(content_en).toContain('an unsigned one also taints the kernel');
    expect(content_en).toContain('which the simulated `dmesg` leaves out');
    expect(content_zh).toContain('在核心原始碼之外建置（out-of-tree）的模組');
    expect(content_zh).toContain('載入未簽章的模組，也會污染核心');
    expect(content_zh).toContain('模擬的 `dmesg` 省略了這一行');
  });
});
