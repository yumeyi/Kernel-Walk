import { describe, expect, it } from 'vitest';
import { buildSystemTrace } from './engine';
import { LISTINGS } from './listings';
import { boot } from './scenarios/boot';
import { bootStrings } from './scenarios/boot.strings';
import { runProgramStrings } from './scenarios/runProgram.strings';
import { lockContention } from './scenarios/lockContention';
import { memoryAccess } from './scenarios/memoryAccess';
import { memoryAccessStrings } from './scenarios/memoryAccess.strings';
import { networkPacket } from './scenarios/networkPacket';
import { networkPacketStrings } from './scenarios/networkPacket.strings';
import { readFileStrings } from './scenarios/readFile.strings';
import { timerStrings } from './scenarios/timer.strings';
import { vmVsContainer } from './scenarios/vmVsContainer';
import { strings } from './strings';

// Fix13 U14 regression tests for System in Motion (verify_V4).

describe('Fix13 timer', () => {
  it('M-timer-01: the “always uses up the slice” claim is tied to the 4 ms (250 Hz) tick', () => {
    expect(timerStrings.en['tm.tick.continue']).toContain('4 ms tick (250 Hz)');
    expect(timerStrings.en['tm.tick.continue']).toContain('At 1000 Hz');
    expect(timerStrings['zh-TW']['tm.tick.continue']).toContain('4 ms（250 Hz）');
    expect(timerStrings['zh-TW']['tm.tick.continue']).toContain('1000 Hz');
  });

  it('L-timer-02: the local APIC timer is not described as a countdown to zero', () => {
    expect(timerStrings.en['tm.fire']).not.toContain('counts down to zero');
    expect(timerStrings.en['tm.fire']).toContain('TSC deadline');
    expect(timerStrings['zh-TW']['tm.fire']).not.toContain('倒數到零');
    expect(timerStrings['zh-TW']['tm.fire']).toContain('TSC deadline');
  });
});

describe('Fix13 read-file', () => {
  it('L-read-file-01: the default “none” scheduler follows from the number of hardware queues', () => {
    expect(readFileStrings.en['rf.queue']).toContain('many hardware queues');
    expect(readFileStrings.en['rf.queue']).toContain('mq-deadline');
    expect(readFileStrings['zh-TW']['rf.queue']).toContain('多個硬體佇列');
    expect(readFileStrings['zh-TW']['rf.queue']).toContain('mq-deadline');
  });
});

const listingText = (id: keyof typeof LISTINGS) => LISTINGS[id].code.code;

describe('Fix13 boot', () => {
  it('L-boot-01: after reset RIP holds IP 0xFFF0; 0xFFFFFFF0 is only the fetch address', () => {
    for (const cores of [1, 2] as const) {
      const first = buildSystemTrace(boot, { cores, variant: 'uefi' })[0]!;
      expect(first.state.regs[0]!.rip).toBe('0xfff0 <reset_vector>');
    }
    expect(LISTINGS.resetVector.title).toContain('CS base 0xFFFF0000 + IP 0xFFF0');
  });

  it('L-boot-02 / question 3: GRUB loads the initramfs with `initrd`; the EFI stub exits boot services', () => {
    const src = listingText('bootLoader');
    expect(src).toContain('grub_cmd_initrd');
    expect(src).toContain("kernel's EFI stub, which calls");
    expect(src).not.toMatch(/ExitBootServices\(\) -> jump/);
  });

  it('L-boot-03: the fork() sketch names systemd 255+ posix_spawn() and systemd-executor', () => {
    for (const key of ['boot.services.1', 'boot.services.2'] as const) {
      expect(bootStrings.en[key]).toContain('systemd 255+');
      expect(bootStrings.en[key]).toContain('systemd-executor');
      expect(bootStrings['zh-TW'][key]).toContain('systemd 255 起');
      expect(bootStrings['zh-TW'][key]).toContain('systemd-executor');
    }
    expect(listingText('initC')).toContain('posix_spawn()');
  });
});

describe('Fix13 run-program', () => {
  const en = runProgramStrings.en;
  const zh = runProgramStrings['zh-TW'];

  it('L-run-program-01: the _start address is marked as illustrative', () => {
    expect(en['rp.entry']).toContain('(0x401000, address illustrative)');
    expect(zh['rp.entry']).toContain('（0x401000，位址為示意）');
  });

  it('L-run-program-02: the untouched .rodata page is a property of the simplified model', () => {
    expect(en['rp.write']).toContain('In this simplified model');
    expect(en['rp.write']).toContain('libc start-up has usually mapped');
    expect(zh['rp.write']).toContain('在這個簡化模型中');
    expect(zh['rp.write']).toContain('libc 啟動時就已經映射');
  });

  it('L-run-program-03: the ELF header is checked before the old address space is dropped', () => {
    expect(en['rp.load'].indexOf('checks the ELF header')).toBeLessThan(
      en['rp.load'].indexOf('drops the child'),
    );
    expect(zh['rp.load'].indexOf('檢查 hello 的 ELF 標頭')).toBeLessThan(
      zh['rp.load'].indexOf('丟掉子行程'),
    );
  });
});

describe('Fix13 memory-access', () => {
  it('L-memory-access-01: RIP advances by the 3-byte length of mov rax, [rdi]', () => {
    const rips = new Set<string>();
    for (const variant of memoryAccess.variants)
      for (const cores of [1, 2] as const)
        for (const s of buildSystemTrace(memoryAccess, { cores, variant }))
          for (const r of Object.values(s.state.regs))
            if (r?.rip.includes('read_counter')) rips.add(r.rip.replace(/^\S+ /, ''));
    expect([...rips].sort()).toEqual(['<read_counter+11>', '<read_counter+8>']);
  });

  it('L-memory-access-02: the opening narration names the instruction the code panel shows', () => {
    expect(memoryAccessStrings.en['mem.start']).toContain(
      '`mov rax, [rdi]` with RDI = 0x7f3a1c2a1008',
    );
    expect(memoryAccessStrings['zh-TW']['mem.start']).toContain(
      '`mov rax, [rdi]`（RDI = 0x7f3a1c2a1008）',
    );
  });

  it('L-memory-access-03: waking P1 only usually preempts P2', () => {
    expect(memoryAccessStrings.en['mem.update.1']).toContain('usually preempts P2');
    expect(memoryAccessStrings['zh-TW']['mem.update.1']).toContain('通常會搶占 P2');
  });
});

describe('Fix13 network-packet', () => {
  it('L-network-packet-01: on one core waking the server only usually preempts P2', () => {
    expect(networkPacketStrings.en['np.resume.1']).toContain('usually preempts P2');
    expect(networkPacketStrings['zh-TW']['np.resume.1']).toContain('通常會搶占 P2');
    expect(networkPacketStrings.en).not.toHaveProperty('np.resume');
    for (const variant of networkPacket.variants)
      for (const cores of [1, 2] as const) {
        const keys = buildSystemTrace(networkPacket, { cores, variant }).map(
          (s) => s.narration.key,
        );
        if (keys.some((k) => k.startsWith('np.resume')))
          expect(keys).toContain(cores === 1 ? 'np.resume.1' : 'np.resume.2');
      }
  });
});

describe('Fix13 lock-contention', () => {
  it('L-lock-contention-01: the spinlock variant runs our own spin_lock / spin_unlock, not glibc', () => {
    const src = LISTINGS.spinAppC.code.code;
    expect(src).not.toContain('pthread_spin');
    expect(src).toContain('spin_lock(&lock)');
    expect(src).toContain('spin_unlock(&lock)');
    const seen = new Set<string>();
    for (const cores of [1, 2] as const)
      for (const s of buildSystemTrace(lockContention, { cores, variant: 'spinlock' })) {
        const text = JSON.stringify([s.state.regs, s.state.stack]);
        expect(text).not.toContain('pthread_spin');
        for (const m of text.matchAll(/<(spin_(?:un)?lock)\+\d+>/g)) seen.add(m[0]);
      }
    expect([...seen].sort()).toEqual(['<spin_lock+5>', '<spin_lock+9>', '<spin_unlock+6>']);
  });
});

describe('Fix13 vm-vs-container', () => {
  it('L-vm-vs-container-01: RDI/RSI/RDX keep the openat() arguments across the syscall', () => {
    for (const cores of [1, 2] as const) {
      const t = buildSystemTrace(vmVsContainer, { cores, variant: 'container' });
      const ret = t.find((s) => s.narration.key === 'vc.ctr.ret')!.state.regs[0]!;
      expect(ret.rdi).toContain('AT_FDCWD');
      expect(ret.rsi).toContain('/data/config');
      expect(ret.rdx).toContain('O_RDONLY');
    }
  });
});

describe('Fix13 page note (D4)', () => {
  it('says that the KPTI CR3 switch on kernel entry is not shown', () => {
    expect(strings.en['page.note']).toContain(
      'kernel page-table isolation (KPTI) also switches CR3',
    );
    expect(strings.en['page.note']).toContain('(not shown)');
    expect(strings['zh-TW']['page.note']).toContain('（kernel page-table isolation，KPTI）');
    expect(strings['zh-TW']['page.note']).toContain('切換 CR3（這裡沒有畫出）');
  });

  it('X3 kernel-thread: only kernel-only kthreads descend from kthreadd', () => {
    expect(bootStrings.en['boot.init']).toContain('kernel-only threads, kthreads such as kswapd');
    expect(bootStrings['zh-TW']['boot.init']).toContain('只在核心中執行的核心執行緒');
  });
});
