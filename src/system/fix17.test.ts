import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Changes } from '@/app/system/Changes';
import { MemoryPanel } from '@/app/system/MemoryPanel';
import { ProcessPanel } from '@/app/system/ProcessPanel';
import { I18nProvider } from '@/i18n/I18nProvider';
import { translate } from '@/i18n/locales';
import { diffStates } from './diff';
import { buildSystemTrace, type SystemState, type SystemTrace } from './engine';
import { LISTINGS } from './listings';
import { SCENARIOS, scenarioById } from './scenarios';
import { strings, type StringKey } from './strings';

// Fix17 regression tests for System in Motion (review of 2026-12-10, items #1–#29).

afterEach(cleanup);

const CORES = [1, 2] as const;
function* all(): Generator<{ name: string; trace: SystemTrace }> {
  for (const sc of SCENARIOS)
    for (const v of sc.variants)
      for (const cores of CORES)
        yield {
          name: `${sc.id}:${v}:${cores}`,
          trace: buildSystemTrace(sc, { cores, variant: v }),
        };
}
const traceOf = (id: string, variant: string, cores: 1 | 2) =>
  buildSystemTrace(scenarioById(id)!, { cores, variant });
const step = (trace: SystemTrace, key: string): SystemState => {
  const s = trace.find((x) => x.narration.key === key);
  if (!s) throw new Error(`no step ${key}`);
  return s.state;
};
const marks = (s: SystemState, cpu: number, listing: string) =>
  s.code[cpu]!.find((c) => c.listing === listing)?.marks ?? null;
const text = (locale: 'en' | 'zh-TW', key: string) => translate(strings[locale], key as StringKey);
const listingText = (id: keyof typeof LISTINGS) => LISTINGS[id].code.code;
/** The marks on the (only) line of a listing that contains `needle`. */
const marksOnLine = (id: keyof typeof LISTINGS, needle: string) => {
  const { code, marks: byName } = LISTINGS[id].code;
  const hits = code.split('\n').flatMap((l, i) => (l.includes(needle) ? [i + 1] : []));
  expect(hits, needle).toHaveLength(1);
  return Object.keys(byName).filter((m) => byName[m]!.includes(hits[0]!));
};
const addr = (v: string) => BigInt(v.split(' ')[0]!);

describe('all scenarios', () => {
  it('#17 #26: “(SYS_x)” stays on RAX only in the step that sets it', () => {
    const bad: string[] = [];
    for (const { name, trace } of all())
      trace.forEach((s, i) => {
        s.state.regs.forEach((r, cpu) => {
          const before = trace[i - 1]?.state.regs[cpu]?.rax;
          if (/\(SYS_\w+\)$/.test(r.rax) && before === r.rax)
            bad.push(`${name}:${s.narration.key}`);
        });
      });
    expect(bad).toEqual([]);
  });

  it('#17: read-file copies with the same RAX whether the page was cached or not', () => {
    for (const cores of CORES)
      expect(step(traceOf('read-file', 'hit', cores), 'rf.copy').regs[0]!.rax).toBe(
        step(traceOf('read-file', 'miss', cores), 'rf.copy').regs[0]!.rax,
      );
  });

  it('#1: every page-table frame the boot scenario lists matches a live CR3, and the reverse', () => {
    for (const cores of CORES) {
      for (const s of traceOf('boot', 'uefi', cores)) {
        const pt = s.state.frames.filter((f) => f.use === 'frame.pt').map((f) => f.pfn);
        const live = (['p1', 'p2'] as const)
          .map((p) => s.state.procs[p])
          .filter((p) => p.status !== 'absent')
          .map((p) => p.cr3.replace(/000$/, ''));
        expect([...pt].sort(), `${cores}:${s.narration.key}`).toEqual([...live].sort());
      }
    }
  });
});

describe('boot', () => {
  it('#12 #13: a deeper call moves RSP down, and systemd no longer has a fresh image’s RFLAGS', () => {
    for (const cores of CORES) {
      const tr = traceOf('boot', 'uefi', cores);
      expect(addr(step(tr, 'boot.setup').regs[0]!.rsp)).toBeLessThan(
        addr(step(tr, 'boot.entry').regs[0]!.rsp),
      );
      const mount = step(tr, 'boot.mount').regs[0]!;
      const services = step(tr, cores === 1 ? 'boot.services.1' : 'boot.services.2').regs[0]!;
      expect(mount.rflags).not.toContain('0x202');
      expect(addr(services.rsp)).toBeLessThan(addr(mount.rsp));
    }
  });
});

describe('key-press', () => {
  it('#2: the Enter variant highlights the ICRNL lines its narration explains', () => {
    for (const cores of CORES) {
      const n = cores === 1 ? 1 : 2;
      expect(
        marks(step(traceOf('key-press', 'enter', cores), `key.tty.enter.${n}`), 0, 'ttyKernel'),
      ).toEqual(['icrnl', 'echo']);
      expect(
        marks(step(traceOf('key-press', 'key', cores), `key.tty.key.${n}`), 0, 'ttyKernel'),
      ).toEqual(['echo']);
    }
    expect(LISTINGS.ttyKernel.code.marks.icrnl).toHaveLength(2);
    expect(marksOnLine('ttyKernel', 'I_ICRNL(tty)')).toEqual(['icrnl']);
  });

  it('#15: the worker’s RSP follows the depth of its call stack', () => {
    for (const cores of CORES) {
      const tr = traceOf('key-press', 'enter', cores);
      const at = (k: string) => step(tr, k);
      const echo = at(`key.tty.enter.${cores}`);
      const queue = at('key.queue.enter');
      const wake = at('key.wake');
      expect(echo.stack[0]!.length).toBe(queue.stack[0]!.length + 1);
      expect(addr(echo.regs[0]!.rsp)).toBeLessThan(addr(queue.regs[0]!.rsp));
      expect(wake.regs[0]!.rsp).toBe(echo.regs[0]!.rsp);
    }
  });

  it('#14 #16: the scan code becomes a key in the keyboard driver; no command after cat', () => {
    expect(text('en', 'key.read.key')).not.toContain('translates');
    expect(text('en', 'key.ack')).toContain('translates');
    expect(text('zh-TW', 'key.read.enter')).not.toContain('轉換');
    expect(text('zh-TW', 'key.ack')).toContain('轉換成按鍵');
    const cmds = scenarioById('key-press')!.observe.map((o) => o.cmd);
    // an interactive shell drops the rest of a `;` list when Ctrl-C kills cat
    expect(cmds.filter((c) => /\bcat\s*;/.test(c))).toEqual([]);
  });
});

describe('memory-access', () => {
  it('#3 #20: the code panel follows the load, not the finished translation', () => {
    for (const cores of CORES) {
      const miss = step(traceOf('memory-access', 'tlbMiss', cores), 'mem.cacheMiss');
      expect(miss.code[0]).toEqual([{ listing: 'loadAsm', marks: ['load'] }]);
      const fault = traceOf('memory-access', 'fault', cores);
      for (const k of ['mem.retry', 'mem.done.fault'])
        expect(marks(step(fault, k), 0, 'loadAsm')).toEqual(['load', 'next']);
    }
  });

  it('#4: the PTE’s cache line is Modified once the kernel has written the entry', () => {
    for (const cores of CORES) {
      const tr = traceOf('memory-access', 'fault', cores);
      const line = (k: string) => step(tr, k).cache[0]!.find((l) => l.addr === '0x13f58500')?.state;
      expect(line('mem.irq')).toBe('E');
      expect(line(cores === 1 ? 'mem.update.1' : 'mem.update.2')).toBe('M');
      expect(line('mem.retry')).toBe('M');
    }
  });

  it('#19: the fault handler starts with its own arguments', () => {
    for (const cores of CORES) {
      const r = step(traceOf('memory-access', 'fault', cores), 'mem.notPresent').regs[0]!;
      expect(r.rsi).toBe('0x4');
      expect(r.rdi.startsWith('0xffffc9')).toBe(true);
    }
  });

  it('#5: vmstat’s si / so are amounts of memory, not page counts', () => {
    expect(text('en', 'obs.mem.2')).toContain('KiB');
    expect(text('en', 'obs.mem.2')).not.toContain('pages');
    expect(text('zh-TW', 'obs.mem.2')).toContain('KiB');
    expect(text('zh-TW', 'obs.mem.2')).not.toContain('頁數');
  });
});

describe('timer', () => {
  it('#6: the TLB is lit, and its lesson linked, in the step that loads CR3', () => {
    for (const cores of CORES) {
      const tr = traceOf('timer', 'switch', cores);
      const save = step(tr, 'tm.save');
      const load = step(tr, 'tm.load');
      expect(save.regs[0]!.cr3).toBeDefined();
      expect(save.active).toContain('cpu0.tlb');
      expect(save.lessons).toContain('tlb');
      expect(load.active).not.toContain('cpu0.tlb');
      expect(load.lessons).not.toContain('tlb');
    }
  });

  it('#21 #22 #23: RSP, the clock update and switch_to follow the step', () => {
    expect(marksOnLine('timerKernel', 'tick_nohz_handler')).toEqual(['tick']);
    expect(marksOnLine('timerKernel', 'switch_to(prev, next)').sort()).toEqual(['load', 'save']);
    for (const cores of CORES) {
      const tr = traceOf('timer', 'switch', cores);
      expect(addr(step(tr, 'tm.tick.switch').regs[0]!.rsp)).toBeLessThan(
        addr(step(tr, 'tm.pick').regs[0]!.rsp),
      );
      expect(marks(step(tr, 'tm.load'), 0, 'timerKernel')).toContain('load');
    }
  });
});

describe('lock-contention', () => {
  it('#7: futex_wait_setup() checks the value; futex_wait_queue() queues and sleeps', () => {
    const src = listingText('futexKernel');
    expect(src).toMatch(/futex_wait_setup\(uaddr, val/);
    expect(src).not.toMatch(/futex_wait_queue\(uaddr/);
    // schedule() is called inside futex_wait_queue(), as the call stack of lc.futex.sleep shows
    expect(src.indexOf('schedule();')).toBeGreaterThan(src.indexOf('void futex_wait_queue('));
    for (const locale of ['en', 'zh-TW'] as const) {
      const trap = text(locale, 'lc.futex.trap');
      expect(trap).toContain('futex_wait_setup()');
      // the check is named first and belongs to futex_wait_setup(); the queueing comes after
      expect(trap.indexOf('futex_wait_setup()')).toBeLessThan(trap.indexOf('futex_wait_queue()'));
      expect(trap.match(/futex_wait_queue\(\)/g)).toHaveLength(1);
    }
    for (const cores of CORES) {
      const sleep = step(traceOf('lock-contention', 'futex', cores), 'lc.futex.sleep');
      expect(sleep.stack[cores - 1]!.slice(0, 3)).toEqual([
        '__schedule',
        'schedule',
        'futex_wait_queue',
      ]);
    }
  });

  it('#8: wake_up_q() is lit when T2 is woken, not while it still waits', () => {
    for (const cores of CORES) {
      const tr = traceOf('lock-contention', 'futex', cores);
      const call = step(tr, `lc.futex.run1.${cores}`);
      const wake = step(tr, `lc.futex.wake.${cores}`);
      expect(call.procs.p2.status).toBe('waiting');
      expect(marks(call, 0, 'futexKernel')).toEqual(['wakeop']);
      expect(wake.procs.p2.status).toBe('ready');
      expect(marks(wake, 0, 'futexKernel')).toEqual(['wake']);
      expect(marks(wake, 0, 'mutexAppC')).toBeNull();
    }
  });

  it('#24 #25: every cross-core transfer costs the same; T1 and T2 keep their own frames', () => {
    const spin = traceOf('lock-contention', 'spinlock', 2);
    expect(step(spin, 'lc.spin.win').stepNs).toBe(
      step(traceOf('lock-contention', 'futex', 2), 'lc.cas.2').stepNs,
    );
    const tr = traceOf('lock-contention', 'futex', 2);
    const acq = step(tr, 'lc.futex.acq');
    expect(acq.regs[0]!.rsp).toBe(tr[0]!.state.regs[0]!.rsp);
    for (const { name, trace } of all())
      if (name.startsWith('lock-contention'))
        for (const s of trace)
          s.state.stack.forEach((st) => {
            if (st.includes('start_thread'))
              expect(st.at(-1), `${name}:${s.narration.key}`).toBe('clone3');
          });
  });
});

describe('network-packet', () => {
  it('#9: tcp_recvmsg()’s msg is the kernel’s msghdr, which holds the msg_iter copied to next', () => {
    for (const cores of CORES) {
      const tr = traceOf('network-packet', 'blocking', cores);
      const msg = addr(step(tr, `np.resume.${cores}`).regs[0]!.rsi);
      const iter = addr(step(tr, 'np.copy').regs[0]!.rdx);
      expect(msg).toBeGreaterThan(0xffff800000000000n);
      expect(iter - msg).toBe(0x10n);
    }
  });
});

describe('vm-vs-container', () => {
  it('#10: the guest is in virtqueue_add_split() while it fills the ring, in vp_notify() after', () => {
    for (const cores of CORES) {
      const tr = traceOf('vm-vs-container', 'vm', cores);
      for (const k of ['vc.vm.start', 'vc.vm.ept']) {
        const s = step(tr, k);
        expect(marks(s, 0, 'vmGuestC')).toEqual(['ring']);
        expect(s.regs[0]!.rip).toContain('<virtqueue_add_split+');
        expect(s.stack[0]![0]).toBe('virtqueue_add_split');
        expect(s.regs[0]!.rdx).not.toContain('notify port');
      }
      const enter = step(tr, 'vc.vm.enter');
      expect(enter.regs[0]!.rip).toContain('<vp_notify+22>');
      expect(enter.stack[0]![0]).toBe('vp_notify');
    }
  });

  it('#27: back in user mode the container shows its own code', () => {
    for (const cores of CORES) {
      const tr = traceOf('vm-vs-container', 'container', cores);
      expect(marks(step(tr, 'vc.ctr.ret'), 0, 'containerAppC')).toEqual(['open']);
      expect(step(tr, 'vc.done').code[0]).toEqual([{ listing: 'containerAppC', marks: ['open'] }]);
    }
  });
});

describe('read-file', () => {
  it('#18: the strace note names the two calls the filter keeps', () => {
    for (const locale of ['en', 'zh-TW'] as const) {
      expect(text(locale, 'obs.rf.0')).toContain('openat()');
      expect(text(locale, 'obs.rf.0')).toContain('read()');
    }
    expect(text('en', 'obs.rf.0')).not.toContain('each system call');
    expect(text('zh-TW', 'obs.rf.0')).not.toContain('每個系統呼叫');
  });
});

describe('shared views', () => {
  const t =
    (locale: 'en' | 'zh-TW') => (key: StringKey, params?: Record<string, string | number>) =>
      translate(strings[locale], key, params);
  const wrap = (locale: 'en' | 'zh-TW', el: ReturnType<typeof createElement>) =>
    render(createElement(I18nProvider, { locale, children: null }, el));

  it('#11: zh notes are not wrapped in half-width parentheses (memory panel and change list)', () => {
    for (const [id, variant, key] of [
      ['read-file', 'hit', 'rf.copy'],
      ['lock-contention', 'futex', 'lc.cas.2'],
    ] as const) {
      const tr = traceOf(id, variant, 2);
      const i = tr.findIndex((s) => s.narration.key === key);
      const state = tr[i]!.state;
      const prev = tr[i - 1]!.state;
      const panel = wrap(
        'zh-TW',
        createElement(MemoryPanel, { state, prev, t: t('zh-TW') } as never),
      ).container.textContent!;
      cleanup();
      const list = wrap(
        'zh-TW',
        createElement(Changes, {
          changes: diffStates(prev, state),
          state,
          next: undefined,
          t: t('zh-TW'),
        }),
      ).container.textContent!;
      cleanup();
      for (const shown of [panel, list]) {
        expect(shown, key).not.toMatch(/\([^()]*[一-鿿（）][^()]*\)/);
        expect(shown, key).not.toMatch(/（[^（）]*（/);
      }
    }
  });

  it('#29: the CPU row lights up when “—” becomes a CPU number', () => {
    const tr = traceOf('run-program', 'shell', 1);
    const i = tr.findIndex(
      (s, n) =>
        n > 0 && tr[n - 1]!.state.procs.p2.status === 'new' && s.state.procs.p2.status !== 'new',
    );
    expect(i).toBeGreaterThan(0);
    const { container } = wrap(
      'en',
      createElement(ProcessPanel, {
        state: tr[i]!.state,
        prev: tr[i - 1]!.state,
        t: t('en'),
      } as never),
    );
    const dts = [...container.querySelectorAll('dt')].filter(
      (d) => d.textContent === t('en')('pcb.cpu'),
    );
    const p2 = dts
      .map((d) => d.nextElementSibling!)
      .find((dd) => dd.textContent === '0' && dd.className.includes('text-accent'));
    expect(p2, 'a highlighted CPU cell').toBeDefined();
  });
});
