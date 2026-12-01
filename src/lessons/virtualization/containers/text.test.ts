import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import model from './model?raw';

describe('containers lesson text', () => {
  it('Fix5: the writable layer is like copy-on-write file systems, not log-structured ones', () => {
    expect(content_en).toContain('copy-on-write file systems of');
    expect(content_en).not.toContain('log-structured file systems of');
    expect(content_zh).toContain('寫入時複製檔案系統是同樣的想法');
    expect(content_zh).not.toContain('id="log-structured-fs"');
  });

  it('Fix6: the namespaces row is glossed 命名空間, not namespace again', () => {
    expect(content_zh).toContain('| Namespace（命名空間：pid、');
    expect(content_zh).not.toContain('Namespace（namespace：');
  });

  it('Fix10 X3-3: cgroups were merged in Linux 2.6.24 (2008), not 2007', () => {
    expect(model).not.toMatch(/cgroups? (from|自) 2007/);
    expect(model).toContain('cgroups merged in Linux 2.6.24 in 2008');
    expect(model).toContain('cgroup 自 2008 年的 Linux 2.6.24 起');
  });

  it('Fix14 L-containers-01: the IPC namespace isolates System V IPC and POSIX message queues only', () => {
    expect(model).not.toContain('own System V and POSIX IPC objects');
    expect(model).toContain('own System V IPC objects and POSIX message queues');
    expect(model).not.toContain('自己的 System V 與 POSIX IPC 物件');
    expect(model).toContain('自己的 System V IPC 物件與 POSIX 訊息佇列');
  });
});
