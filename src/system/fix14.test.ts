import { describe, expect, it } from 'vitest';
import { buildSystemTrace, type Scenario } from './engine';
import { LISTINGS } from './listings';
import { boot } from './scenarios/boot';
import { bootStrings } from './scenarios/boot.strings';
import { keyPress } from './scenarios/keyPress';
import { keyPressStrings } from './scenarios/keyPress.strings';
import { lockContention } from './scenarios/lockContention';
import { lockContentionStrings } from './scenarios/lockContention.strings';
import { readFile } from './scenarios/readFile';
import { readFileStrings } from './scenarios/readFile.strings';
import { runProgram } from './scenarios/runProgram';
import { timer } from './scenarios/timer';
import { strings } from './strings';
import { timerStrings } from './scenarios/timer.strings';

// Fix14 U14 / V6 regression tests for System in Motion.

const listingText = (id: keyof typeof LISTINGS) => LISTINGS[id].code.code;

/** Every step of every variant on one and two cores. */
const allSteps = <V extends string>(sc: Scenario<V>) =>
  sc.variants.flatMap((variant) =>
    ([1, 2] as const).flatMap((cores) => buildSystemTrace(sc, { cores, variant })),
  );

describe('Fix14 key-press', () => {
  it('M-key-press-01: the line discipline echoes, then queues, then (for a newline) wakes', () => {
    const lines = LISTINGS.ttyKernel.code.marks;
    const at = (m: string) => Math.min(...lines[m]!);
    expect(at('echo')).toBeLessThan(at('tty'));
    expect(at('tty')).toBeLessThan(at('line'));
    expect(at('line')).toBeLessThan(at('wake'));
    for (const variant of keyPress.variants)
      for (const cores of [1, 2] as const) {
        const t = buildSystemTrace(keyPress, { cores, variant });
        const order = t
          .flatMap((s) => s.state.code[0]!.find((c) => c.listing === 'ttyKernel')?.marks ?? [])
          .filter((m) => ['echo', 'tty', 'line', 'wake'].includes(m));
        expect([...new Set(order)], `${variant}:${cores}`).toEqual(
          variant === 'enter' ? ['echo', 'tty', 'line', 'wake'] : ['echo', 'tty'],
        );
        const echo = t.findIndex((s) => s.state.message?.label.startsWith('echo '));
        const queue = t.findIndex((s) => s.state.message?.label.startsWith('put_tty_queue('));
        expect(echo, `${variant}:${cores}`).toBeGreaterThan(0);
        expect(queue, `${variant}:${cores}`).toBe(echo + 1);
      }
  });

  it('L-key-press-02: Enter sends a carriage return that ICRNL turns into a newline', () => {
    expect(keyPressStrings.en['key.tty.enter.1']).toContain('carriage return (Enter sends `\\r`)');
    expect(keyPressStrings.en['key.tty.enter.2']).toContain('(`ICRNL`)');
    expect(keyPressStrings['zh-TW']['key.tty.enter.1']).toContain(
      '歸位字元（Enter 送出的是 `\\r`）',
    );
    expect(keyPressStrings['zh-TW']['key.tty.enter.2']).toContain('依 `ICRNL` 把它轉成換行字元');
    expect(listingText('ttyKernel')).toContain('I_ICRNL(tty)');
    for (const lang of ['en', 'zh-TW'] as const) {
      expect(keyPressStrings[lang]).not.toHaveProperty('key.echo');
      expect(keyPressStrings[lang]['key.tty.enter.1']).not.toContain('hands the newline');
    }
  });
});

describe('Fix14 read-file', () => {
  it('L-read-file-01: the NVMe default follows from the queue count, not from “no seek time”', () => {
    expect(readFileStrings.en['rf.queue']).toContain(
      'NVMe drives have many hardware queues, so by default Linux applies no I/O scheduler',
    );
    expect(readFileStrings.en['rf.queue']).not.toContain('seek');
    expect(readFileStrings['zh-TW']['rf.queue']).toContain(
      'NVMe 裝置有多個硬體佇列，所以 Linux 預設不替它套用 I/O 排程器',
    );
    expect(readFileStrings['zh-TW']['rf.queue']).not.toContain('seek');
  });

  it('L-read-file-02: the RIP after `syscall` in read() follows the listing encoding (5 + 2 bytes)', () => {
    expect(listingText('readAsm')).toMatch(/mov {3}eax, 0[\s\S]*\n {4}syscall/);
    const rips = new Set<string>();
    for (const s of [...allSteps(readFile), ...allSteps(keyPress)]) {
      const text = JSON.stringify([s.state.regs, s.state.ptRegs]);
      for (const m of text.matchAll(/<read\+\d+>/g)) rips.add(m[0]);
    }
    expect([...rips]).toEqual(['<read+7>']);
  });
});

describe('Fix14 lock-contention', () => {
  it('L-lock-contention-01: spinlock step 0 is about to run xchg (+5) with EAX = 1', () => {
    for (const cores of [1, 2] as const) {
      const s = buildSystemTrace(lockContention, { cores, variant: 'spinlock' })[0]!;
      const r = s.state.regs[cores - 1]!;
      expect(r.rip).toContain('<spin_lock+5>');
      expect(r.rax).toBe('0x1');
      const asm = s.state.code[cores - 1]!.find((c) => c.listing === 'spinAsm')!;
      expect(asm.marks).toEqual(['xchg']);
    }
    expect(LISTINGS.spinAsm.code.marks.xchg).toHaveLength(1);
    expect(LISTINGS.spinAsm.code.marks.test).toHaveLength(1);
  });

  it('question 2: the single-core futex wake-up does not mention a second CPU or an IPI', () => {
    for (const lang of ['en', 'zh-TW'] as const) {
      const one = lockContentionStrings[lang]['lc.futex.wake.1'];
      expect(one).not.toContain('IPI');
      expect(lockContentionStrings[lang]['lc.futex.wake.2']).toContain('IPI');
      expect(lockContentionStrings[lang]).not.toHaveProperty('lc.futex.wake');
    }
    for (const cores of [1, 2] as const) {
      const keys = buildSystemTrace(lockContention, { cores, variant: 'futex' }).map(
        (s) => s.narration.key,
      );
      expect(keys).toContain(`lc.futex.wake.${cores}`);
    }
  });
});

describe('Fix14 boot', () => {
  const names = (s: { state: { procs: { p2: { vm?: readonly { name: string }[] } } } }) =>
    (s.state.procs.p2.vm ?? []).map((r) => r.name);

  it('L-boot-01 (D6): after execve() agetty starts in ld.so; libc appears once ld.so has run', () => {
    const t = buildSystemTrace(boot, { cores: 1, variant: 'uefi' });
    const i = t.findIndex((s) => s.narration.key === 'boot.services.1');
    const saved = t[i]!.state.ptRegs.p2!;
    expect(saved.rip).toContain('<_start+0>');
    expect(saved.rip.startsWith('0x7f1c2abe')).toBe(true);
    expect(names(t[i]!)).toContain('ld-linux-x86-64.so.2');
    expect(names(t[i]!)).not.toContain('libc.so.6');
    expect(names(t[i + 1]!)).toEqual(expect.arrayContaining(['libc.so.6', 'ld-linux-x86-64.so.2']));
    // Two cores: agetty is already in main() at that step, so libc is mapped.
    const t2 = buildSystemTrace(boot, { cores: 2, variant: 'uefi' });
    const j = t2.findIndex((s) => s.narration.key === 'boot.services.2');
    expect(t2[j]!.state.regs[1]!.rip).toContain('<main+');
    expect(names(t2[j]!)).toContain('libc.so.6');
  });

  it('PID 1 is the ancestor of nearly, not every, user-space process (usermode helpers)', () => {
    expect(bootStrings.en['boot.init']).toContain('Nearly every later user-space process');
    expect(bootStrings.en['boot.init']).toContain('such as `modprobe`');
    expect(bootStrings['zh-TW']['boot.init']).toContain('之後幾乎所有使用者空間行程');
    expect(bootStrings['zh-TW']['boot.init']).toContain('例如 `modprobe`，也是 `kthreadd` 的後代');
  });
});

describe('Fix14 run-program', () => {
  it('L-run-program-01 (D7): on two cores hello’s top-level table stays referenced by CPU 1’s idle', () => {
    for (const variant of runProgram.variants)
      for (const cores of [1, 2] as const) {
        const t = buildSystemTrace(runProgram, { cores, variant });
        const back = t.find((s) => s.narration.key === `rp.back.${cores}`);
        if (!back) continue;
        const pgd = back.state.frames.find((f) => f.pfn === '0x11d02')!;
        expect(pgd.use, `${variant}:${cores}`).toBe(cores === 1 ? 'frame.free' : 'frame.ptLazy');
      }
    expect(strings.en['frame.ptLazy']).toContain(
      'still referenced by CPU 1’s idle task (lazy TLB)',
    );
    expect(strings['zh-TW']['frame.ptLazy']).toContain('CPU 1 的 idle 任務仍以 lazy TLB 參考著');
    expect(strings.en['frame.ptExit']).toContain('freed after the switch to the next user task');
    expect(strings['zh-TW']['frame.ptExit']).toContain('切換到下一個使用者行程之後才釋放');
  });
});

describe('Fix14 listings', () => {
  it('L-listings-01: entry_SYSCALL_64 pushes the user RSP before R11 and RCX', () => {
    const src = listingText('syscallEntry');
    const at = (s: string) => src.indexOf(s);
    expect(at('push [tss.sp2]')).toBeGreaterThan(at('mov  [tss.sp2], rsp'));
    expect(at('push [tss.sp2]')).toBeLessThan(at('push r11'));
    expect(at('push r11')).toBeLessThan(at('push rcx'));
    expect(src).not.toContain('user RSP and the other registers');
  });

  it('L-listings-02: the timer stub calls its own C handler, not common_interrupt', () => {
    const { code, marks } = LISTINGS.irqEntry.code;
    const lines = code.split('\n');
    const sysvec = marks.sysvec!.map((n) => lines[n - 1]!).join('\n');
    expect(sysvec).toContain('call  sysvec_apic_timer_interrupt');
    expect(sysvec).not.toContain('common_interrupt ;');
    expect(lines[marks.call![0]! - 1]).toContain('call  common_interrupt');
    expect(marks.call).toHaveLength(1);
  });
});

describe('Fix14 timer', () => {
  it('L-timer-01: when `mov [rdi + TASK_sp], rsp` is highlighted, RDI / RSI are prev / next', () => {
    for (const cores of [1, 2] as const) {
      const t = buildSystemTrace(timer, { cores, variant: 'switch' });
      const save = t.find((s) => s.narration.key === 'tm.save')!.state.regs[0]!;
      const load = t.find((s) => s.narration.key === 'tm.load')!.state.regs[0]!;
      expect(save.rip).toContain('<__switch_to_asm+12>');
      expect(save.rdi).toBe(load.rdi);
      expect(save.rsi).toBe(load.rsi);
      expect(save.rdi).toBe('0xffff888005a1c000');
    }
  });

  it('R1-system-timer-01: the EEVDF bound is for the default slice and is about 3 ms', () => {
    expect(timerStrings.en['tm.tick.continue']).toContain(
      '(Linux 6.6+ EEVDF default slice: at most about 3 ms)',
    );
    expect(timerStrings['zh-TW']['tm.tick.continue']).toContain(
      '（Linux 6.6 起 EEVDF 的預設時間配額：最多約 3 ms）',
    );
    for (const lang of ['en', 'zh-TW'] as const)
      expect(timerStrings[lang]['tm.tick.continue']).not.toContain('2.8 ms');
  });

  it('L-context-switch-01: the narration names switch_mm_irqs_off, as the listing does', () => {
    expect(listingText('timerKernel')).toContain('switch_mm_irqs_off');
    for (const lang of ['en', 'zh-TW'] as const) {
      expect(timerStrings[lang]['tm.save']).toContain('`switch_mm_irqs_off`');
      expect(timerStrings[lang]['tm.save']).not.toContain('`switch_mm`');
    }
  });
});
