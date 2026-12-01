import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { code } from './code';
import { strings } from './strings';

describe('system-call-path lesson text', () => {
  it('Fix10 L-system-call-path-01: the entry comment matches one real kernel version', () => {
    // the assembly called the table directly only up to 4.15; __x64_sys_write exists since 4.17
    expect(code.code).not.toContain('call *sys_call_table');
    expect(code.code).toContain('call do_syscall_64()');
    expect(code.code).toContain('6.9+: a switch');
  });
  it('Fix10 U02-2: only the crossing costs a few hundred ns, not the whole trip', () => {
    expect(strings.en['ok.done']).toContain('the crossing itself costs a few hundred nanoseconds');
    expect(strings['zh-TW']['ok.done']).toContain('穿越本身大約花數百奈秒');
  });
  it('Fix10 L-gap-02/D2: a system call needs no page-table switch, except under KPTI', () => {
    expect(content_en).toContain('normally needs no page-table switch');
    expect(content_zh).toContain('所以進入核心通常不必切換 page table');
    expect(content_en).toContain('Linux 4.15 added kernel page-table isolation (KPTI)');
    expect(content_zh).toContain('Linux 4.15 加入了核心 page table 隔離');
  });

  it('Fix14 L-system-call-path-01: the number is checked in C (do_syscall_64), not in the assembly entry', () => {
    expect(content_en).not.toContain('saves registers and validates the number');
    expect(content_en).toContain(
      'then calls a C function (`do_syscall_64`) that checks the number',
    );
    expect(content_zh).not.toContain('儲存暫存器，並驗證編號');
    expect(content_zh).toContain('再呼叫 C 函式（`do_syscall_64`）檢查編號');
    for (const loc of ['en', 'zh-TW'] as const) {
      expect(strings[loc]['step.entry']).toContain('do_syscall_64');
      expect(strings[loc]['step.entry']).not.toMatch(/valid system call|有效的系統呼叫/);
      expect(strings[loc]['step.table']).toMatch(/valid system call|有效的系統呼叫/);
    }
  });
});
