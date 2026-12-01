import { describe, expect, it } from 'vitest';
import { GLOSSARY } from './glossary';

describe('glossary definitions', () => {
  it('every entry has a one-sentence definition in both languages', () => {
    for (const [id, e] of Object.entries(GLOSSARY)) {
      expect(e.definition, id).toBeDefined();
      expect(e.definition!.en.trim().endsWith('.'), `${id} en ends with a period`).toBe(true);
      expect(/[。]$/.test(e.definition!['zh-TW'].trim()), `${id} zh-TW ends with 。`).toBe(true);
      expect(e.definition!.en.length, id).toBeGreaterThan(20);
    }
  });
  it('Fix6: a hard page fault costs milliseconds only on a hard disk', () => {
    const d = GLOSSARY['hard-page-fault']!.definition!;
    expect(d.en).toContain('tens of microseconds on an SSD');
    expect(d['zh-TW']).toMatch(/SSD[^。]*約數十微秒/);
  });
  it('Fix8: a page fault is an exception; trap also covers exceptions', () => {
    const pf = GLOSSARY['page-fault']!.definition!;
    expect(pf.en).toMatch(/^An exception/);
    expect(pf['zh-TW']).toContain('CPU 產生的例外');
    const trap = GLOSSARY.trap!.definition!;
    expect(trap.en).not.toContain('software-generated');
    expect(trap['zh-TW']).toContain('所有例外都稱為 trap');
  });
  it('Fix8: page directory is the top level only in two-level 32-bit paging', () => {
    const d = GLOSSARY['page-directory']!.definition!;
    expect(d.en).not.toMatch(/^The top-level table/);
    expect(d.en).toContain('x86-64');
    expect(d['zh-TW']).toContain('x86-64');
  });
  it('Fix8: en definitions expand RCU, NUMA, RAID and cgroup', () => {
    expect(GLOSSARY.rcu!.definition!.en).toMatch(/^Read-copy-update:/);
    expect(GLOSSARY.numa!.definition!.en).toMatch(/^Non-uniform memory access:/);
    expect(GLOSSARY.raid!.definition!.en).toMatch(/^Redundant array of independent disks:/);
    expect(GLOSSARY.cgroup!.definition!.en).toMatch(/^Control group:/);
  });
  it('Fix9: page fault also covers protection violations; valid–invalid bit 0 is not always illegal', () => {
    const pf = GLOSSARY['page-fault']!.definition!;
    expect(pf.en).toContain('protection bits forbid');
    expect(pf['zh-TW']).toContain('保護位元不允許');
    const vi = GLOSSARY['valid-invalid-bit']!.definition!;
    expect(vi.en).toContain('a legal page that is not loaded');
    expect(vi['zh-TW']).toContain('合法但尚未載入');
  });
  it('Fix9: cgroup and futex have a Chinese gloss; futex is expanded', () => {
    expect(GLOSSARY.cgroup!.zhGloss).toBe('control group，控制群組');
    expect(GLOSSARY.futex!.zhGloss).toContain('fast userspace mutex');
    expect(GLOSSARY.futex!.definition!.en).toMatch(/^Fast userspace mutex:/);
  });
  it('Fix9: a term kept in English with a gloss sorts by its Chinese part', () => {
    for (const [id, e] of Object.entries(GLOSSARY))
      if (e.zhGloss && e['zh-TW'] === e.en)
        expect(e.zhGloss.split('，').at(-1), id).toMatch(/[\u4e00-\u9fff]/);
  });

  it('Fix10 X1: definitions are as wide as the lessons use them and name their conditions', () => {
    expect(GLOSSARY.syndrome!.definition!.en).toContain('exactly one bit');
    expect(GLOSSARY.parity!.definition!.en).toContain('RAID 6');
    expect(GLOSSARY.mutex!.definition!.en).toContain('sleeping');
    expect(GLOSSARY['memory-barrier']!.definition!.en).not.toMatch(/^An instruction/);
    expect(GLOSSARY.starvation!.definition!.en).toMatch(/^A process, thread or request/);
    expect(GLOSSARY['copy-on-write']!.definition!.en).toContain('disk blocks');
    expect(GLOSSARY.dma!.definition!.en).toMatch(/^A transfer method/);
    expect(GLOSSARY.tlb!.definition!.en).toContain('page-table walk');
    expect(GLOSSARY.hypervisor!.definition!.en).toContain('virtual machine monitor (VMM)');
    for (const id of ['kernel', 'virtual-memory', 'ipc', 'no-preemption'])
      expect(GLOSSARY[id], id).toBeDefined();
  });

  it('Fix10 X1-2: page and paging have different zh glosses', () => {
    expect(GLOSSARY.page!.zhGloss).toBe('分頁');
    expect(GLOSSARY.paging!.zhGloss).toBe('記憶體分頁');
  });

  it('Fix11: green thread is not only many-to-one; zero-copy is not only file-to-network', () => {
    const g = GLOSSARY['green-thread']!.definition!;
    expect(g.en).toContain('many-to-one');
    expect(g.en).toContain('spread them over several');
    expect(g['zh-TW']).toContain('分散到多條核心執行緒');
    const z = GLOSSARY['zero-copy']!.definition!;
    expect(z.en).not.toMatch(/^Moving data between a file or device and the network/);
    expect(z.en).toContain('splice()');
    expect(z['zh-TW']).toContain('splice()');
  });

  it('Fix11 Gap B: cross-chapter terms are in the glossary with the site’s established zh terms', () => {
    const zh = (id: string) => {
      const e = GLOSSARY[id];
      expect(e, id).toBeDefined();
      return e!.zhGloss ? `${e!['zh-TW']}（${e!.zhGloss}）` : e!['zh-TW'];
    };
    expect(zh('idt')).toBe('中斷描述子表');
    expect(zh('got')).toBe('全域位移表');
    expect(zh('irq')).toBe('IRQ（interrupt request，中斷請求）');
    expect(zh('apic')).toBe(
      'APIC（Advanced Programmable Interrupt Controller，進階可程式中斷控制器）',
    );
    expect(zh('tlb-reach')).toBe('TLB 涵蓋範圍');
    expect(zh('spurious-wakeup')).toBe('假喚醒');
    expect(zh('access-matrix')).toBe('存取矩陣');
    for (const id of [
      'msi',
      'softirq',
      'smp',
      'mesi',
      'asid',
      'beladys-anomaly',
      'elf',
      'plt',
      'compare-and-swap',
      'test-and-set',
      'aba-problem',
      'dentry',
      'trim',
      'fsck',
      'snapshot',
      'nx-bit',
      'setuid',
      'seccomp',
      'vm-exit',
    ])
      zh(id);
  });

  it('Fix13 X1/X3: definitions match the hardware, the kernel and the lessons', () => {
    const d = (id: string) => GLOSSARY[id]!.definition!;
    expect(d('virtual-memory').en).not.toContain('by the hardware to physical memory or to disk');
    expect(d('virtual-memory').en).toContain('the OS backs with disk');
    expect(d('virtual-memory')['zh-TW']).toContain('由作業系統以磁碟作為後備');
    expect(d('apic').en).toContain('each logical CPU');
    expect(d('apic').en).not.toContain('to the cores');
    expect(d('apic')['zh-TW']).toContain('每個邏輯 CPU');
    expect(d('mount-namespace').en).not.toContain('by default');
    expect(d('mount-namespace').en).toContain('systemd makes mounts shared');
    expect(d('mount-namespace')['zh-TW']).toContain('systemd 會把掛載設為 shared');
    expect(d('mailbox').en).not.toMatch(/^A kernel object/);
    expect(d('mailbox')['zh-TW']).toContain('通常由核心保存');
    expect(d('peer-to-peer').en).toContain('in the pure form');
    expect(d('peer-to-peer')['zh-TW']).toContain('純粹形式');
    expect(d('daemon')['zh-TW']).toContain('列印');
    expect(d('zero-copy').en).toContain('strictly, only when no CPU copy remains');
    expect(d('zero-copy')['zh-TW']).toContain('嚴格來說');
    expect(d('kernel-thread').en).toContain('kthreadd');
    expect(d('kernel-thread').en).toContain('In threading models');
    expect(d('kernel-thread')['zh-TW']).toContain('kthreadd');
    for (const id of ['active-list', 'inactive-list']) {
      expect(d(id).en).toContain('multi-generational');
      expect(d(id)['zh-TW']).toContain('多世代');
    }
    expect(d('swap-space').en).toContain('zram');
  });

  it('Fix14 X1: definitions keep the lessons’ conditions', () => {
    const d = (id: string) => GLOSSARY[id]!.definition!;
    expect(d('session-semantics').en).toContain('already have it open keep seeing the old version');
    expect(d('session-semantics')['zh-TW']).toContain('已經開著檔案的用戶端仍看到舊版本');
    expect(d('logical-clock').en).not.toContain('orders events by causality');
    expect(d('logical-clock').en).toContain('only vector clocks');
    expect(d('logical-clock')['zh-TW']).toContain('向量時鐘');
    expect(d('got').en).not.toContain('writable data');
    expect(d('got').en).toContain('RELRO (relocation read-only)');
    expect(d('got')['zh-TW']).toContain('RELRO');
    expect(d('microkernel').en).toContain('address spaces');
    expect(d('microkernel')['zh-TW']).toContain('位址空間');
  });
});
