import { vmVsContainerStrings } from './scenarios/vmVsContainer.strings';
import { describe, expect, it } from 'vitest';
import { fitFont } from '@/app/system/fit';
import { componentName } from '@/app/system/names';
import { SIMPLIFIED_RE } from '@/i18n/simplified';
import { lessonById } from '@/lessons/registry';
import {
  BOXES,
  COMPONENTS,
  RAM_IDS,
  hopAllowed,
  pathPoints,
  VIEW,
  type CompId,
} from './components';
import {
  buildSystemTrace,
  cr3Of,
  lessonsInTrace,
  type Cores,
  type Scenario,
  type SystemState,
  type SystemTrace,
} from './engine';
import { SCENARIOS } from './scenarios';
import { runProgramStrings } from './scenarios/runProgram.strings';
import { boot } from './scenarios/boot';
import { keyPress } from './scenarios/keyPress';
import { lockContention } from './scenarios/lockContention';
import { memoryAccess } from './scenarios/memoryAccess';
import { networkPacket } from './scenarios/networkPacket';
import { readFile } from './scenarios/readFile';
import { runProgram } from './scenarios/runProgram';
import { timer } from './scenarios/timer';
import { vmVsContainer } from './scenarios/vmVsContainer';
import { IF_START, irqStack, kstack } from './scenarios/cpu';
import { LISTINGS } from './listings';
import { STRING_PARTS, strings, type StringKey } from './strings';

const CORES: Cores[] = [1, 2];
const placeholders = (s: string) =>
  [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();
const build = <V extends string>(sc: Scenario<V>, variant: V, cores: Cores) =>
  buildSystemTrace(sc, { variant, cores });
const msgIndex = (t: SystemTrace, pred: (s: SystemState) => boolean) =>
  t.findIndex((s) => pred(s.state));
const labeled = (prefix: string) => (s: SystemState) => !!s.message?.label.startsWith(prefix);

function all(): { name: string; trace: SystemTrace }[] {
  return SCENARIOS.flatMap((sc) =>
    sc.variants.flatMap((variant) =>
      CORES.map((cores) => ({
        name: `${sc.id}/${variant}/${cores}`,
        trace: buildSystemTrace(sc, { cores, variant }),
      })),
    ),
  );
}

describe('strings', () => {
  it('have the same keys and placeholders in both locales, per file', () => {
    for (const part of STRING_PARTS) {
      expect(Object.keys(part['zh-TW']).sort()).toEqual(Object.keys(part.en).sort());
    }
    for (const key of Object.keys(strings.en) as StringKey[]) {
      expect(placeholders(strings['zh-TW'][key]), key).toEqual(placeholders(strings.en[key]));
    }
  });

  it('never use Simplified Chinese characters', () => {
    for (const [k, v] of Object.entries(strings['zh-TW'])) {
      expect(SIMPLIFIED_RE.test(v), `${k}: ${v}`).toBe(false);
    }
  });

  it('do not define a key in two files', () => {
    const seen = new Map<string, number>();
    STRING_PARTS.forEach((p, i) =>
      Object.keys(p.en).forEach((k) => {
        expect(seen.get(k), `${k} defined twice`).toBeUndefined();
        seen.set(k, i);
      }),
    );
  });
});

describe('machine layout', () => {
  it('keeps every box inside the view and boxes of a row apart', () => {
    for (const id of COMPONENTS) {
      const b = BOXES[id];
      expect(b.x >= 0 && b.y >= 0 && b.x + b.w <= VIEW.w && b.y + b.h <= VIEW.h, id).toBe(true);
      if (b.parent) {
        const p = BOXES[b.parent];
        expect(
          b.x >= p.x && b.x + b.w <= p.x + p.w && b.y >= p.y && b.y + b.h <= p.y + p.h,
          id,
        ).toBe(true);
      }
      for (const other of COMPONENTS) {
        const o = BOXES[other];
        if (other === id || o.row !== b.row) continue;
        const apart = b.x + b.w <= o.x || o.x + o.w <= b.x || b.y + b.h <= o.y || o.y + o.h <= b.y;
        expect(apart, `${id} overlaps ${other}`).toBe(true);
      }
    }
  });

  it('rejects shortcuts that real hardware does not have', () => {
    expect(hopAllowed('disk', 'ram')).toBe(false); // must use the bus
    expect(hopAllowed('driver', 'disk')).toBe(false); // software needs a CPU
    expect(hopAllowed('cpu0.tlb', 'bus')).toBe(false); // the walker reads through the cache
    expect(hopAllowed('cpu0.tlb', 'cpu1.cache')).toBe(false);
    expect(hopAllowed('cpu0.timer', 'cpu0')).toBe(true);
    expect(hopAllowed('cpu0.cache', 'bus')).toBe(true);
  });
});

describe.each(all())('$name', ({ name, trace }) => {
  it('emits valid narration, lessons, labels, cells, components and hops', () => {
    expect(trace.length).toBeGreaterThan(3);
    for (const [i, step] of trace.entries()) {
      const where = `${name} step ${i + 1}`;
      const s = step.state;
      expect(strings.en[step.narration.key], where).toBeTypeOf('string');
      expect(placeholders(strings.en[step.narration.key]), where).toEqual(
        Object.keys(step.narration.params ?? {}).sort(),
      );
      expect(s.lessons.length, where).toBeGreaterThan(0);
      for (const id of s.lessons) {
        expect(lessonById(id), `${where}: lesson ${id}`).toBeDefined();
        expect(strings.en[`role.${id}` as StringKey], `${where}: role.${id}`).toBeTypeOf('string');
      }
      for (const id of s.active) expect(BOXES[id], `${where}: ${id}`).toBeDefined();
      for (const [id, key] of Object.entries(s.labels)) {
        expect(strings.en[key as StringKey], `${where}: label of ${id}`).toBeTypeOf('string');
      }
      for (const [id, cell] of Object.entries(s.cells)) {
        expect(placeholders(strings.en[cell!.text]), `${where}: cell ${id}`).toEqual(
          Object.keys(cell!.params ?? {}).sort(),
        );
      }
      for (const p of Object.values(s.procs)) {
        expect(strings.en[p.label], where).toBeTypeOf('string');
        expect(p.cpu, where).toBeLessThan(s.cores);
      }
      const msg = s.message;
      if (msg) {
        expect(msg.path.length, where).toBeGreaterThanOrEqual(2);
        for (let h = 0; h + 1 < msg.path.length; h++) {
          const [a, b] = [msg.path[h]!, msg.path[h + 1]!];
          expect(hopAllowed(a, b), `${where}: ${a} → ${b}`).toBe(true);
        }
        for (const [x, y] of pathPoints(msg.path)) {
          expect(Number.isFinite(x) && Number.isFinite(y), where).toBe(true);
        }
      }
      if (s.cores === 1) {
        const used: CompId[] = [...s.active, ...(msg?.path ?? [])];
        expect(
          used.some((c) => c.startsWith('cpu1')),
          `${where}: uses CPU 1`,
        ).toBe(false);
      }
      expect(s.cpus).toHaveLength(s.cores);
      // A process shown as running is the one its CPU runs.
      for (const [id, p] of Object.entries(s.procs)) {
        if (p.status !== 'running') continue;
        const run = s.cpus[p.cpu]!.running;
        expect(
          [
            `run.${id}`,
            `run.${id}k`,
            'run.isr',
            'run.softirq',
            'run.sched',
            'run.fault',
            'run.walk',
            'run.kworker',
            'run.vmm',
          ],
          `${where}: ${id}`,
        ).toContain(run);
      }
    }
  });

  it('freezes every state', () => {
    for (const step of trace) {
      expect(Object.isFrozen(step.state)).toBe(true);
      expect(Object.isFrozen(step.state.procs.p1)).toBe(true);
      expect(Object.isFrozen(step.state.cells)).toBe(true);
    }
  });

  it('ends with no message in flight and lessons to read', () => {
    expect(trace.at(-1)!.state.message).toBeNull();
    expect(lessonsInTrace(trace).length).toBeGreaterThan(2);
  });
});

describe('read a file', () => {
  it('ends with the data in P1’s buffer, P1 running in user mode', () => {
    for (const variant of readFile.variants) {
      for (const cores of CORES) {
        const end = build(readFile, variant, cores).at(-1)!.state;
        expect(end.cells['ram.buf']?.params).toEqual({ n: 4096 });
        expect(end.cells['ram.pc']?.text).toBe('page.ready');
        expect(end.procs.p1.status).toBe('running');
        expect(end.cpus[0]).toMatchObject({ mode: 'user', running: 'run.p1' });
      }
    }
  });

  it('a cache hit never touches the SSD or sleeps', () => {
    for (const cores of CORES) {
      const t = build(readFile, 'hit', cores);
      expect(t.some((s) => s.state.cells.disk?.text === 'cell.busy')).toBe(false);
      expect(t.some((s) => s.state.procs.p1.status !== 'running')).toBe(false);
      expect(t.some((s) => s.state.message?.kind === 'interrupt')).toBe(false);
    }
  });

  it('a miss: DMA bypasses the CPU before the interrupt, the copy uses the CPU after it', () => {
    for (const cores of CORES) {
      const t = build(readFile, 'miss', cores);
      const dma = msgIndex(t, labeled('DMA'));
      const irq = msgIndex(t, (s) => s.message?.kind === 'interrupt');
      const copy = msgIndex(t, labeled('copy_to_user'));
      expect(0 < dma && dma < irq && irq < copy).toBe(true);
      for (const s of t.slice(dma, irq + 2)) expect(s.state.procs.p1.status).toBe('waiting');
      expect(t[dma]!.state.message!.path.some((c) => c.startsWith('cpu'))).toBe(false);
      expect(t[copy]!.state.message!.path).toContain('cpu0');
    }
  });

  it('single core runs P2 on CPU 0 meanwhile; dual core idles CPU 0 and keeps P2 on CPU 1', () => {
    const one = build(readFile, 'miss', 1);
    expect(
      one.some(
        (s) => s.state.procs.p1.status === 'waiting' && s.state.cpus[0]!.running === 'run.p2',
      ),
    ).toBe(true);
    const two = build(readFile, 'miss', 2);
    for (const s of two) expect(s.state.procs.p2).toMatchObject({ status: 'running', cpu: 1 });
    expect(two.some((s) => s.state.cpus[0]!.mode === 'idle')).toBe(true);
  });
});

describe('boot', () => {
  it('starts powered off with no processes, and runs firmware before the kernel', () => {
    for (const cores of CORES) {
      const t = build(boot, 'uefi', cores);
      expect(t[0]!.state.cpus[0]!.mode).toBe('firmware');
      const firstKernel = msgIndex(t, (s) => s.cpus[0]!.mode === 'kernel');
      const firstUser = msgIndex(t, (s) => s.cpus[0]!.mode === 'user');
      expect(firstKernel).toBeGreaterThan(0);
      expect(firstUser).toBeGreaterThan(firstKernel);
      expect(t[firstUser]!.state.procs.p1.status).toBe('running');
      for (const s of t.slice(0, firstUser)) {
        expect(Object.values(s.state.procs).every((p) => p.status === 'absent')).toBe(true);
      }
    }
  });

  it('dual core: CPU 1 stays off until CPU 0 sends the start-up IPI', () => {
    const t = build(boot, 'uefi', 2);
    const ipi = msgIndex(t, labeled('INIT'));
    expect(ipi).toBeGreaterThan(0);
    for (const s of t.slice(0, ipi)) expect(s.state.cpus[1]!.mode).toBe('off');
    expect(t[ipi]!.state.cpus[1]!.mode).toBe('idle');
    expect(build(boot, 'uefi', 1).some((s) => s.state.message?.label.startsWith('INIT'))).toBe(
      false,
    );
  });
});

describe('run a program', () => {
  it('fork → exec → page fault → exit → reap, in that order', () => {
    for (const cores of CORES) {
      const t = build(runProgram, 'shell', cores);
      const order = ['fork', 'execve', '#PF', 'exit', 'waitpid() →'].map((l) =>
        msgIndex(t, labeled(l)),
      );
      expect(
        order.every((i, k) => i > 0 && (k === 0 || i > order[k - 1]!)),
        String(order),
      ).toBe(true);
      const end = t.at(-1)!.state;
      expect(end.procs.p2.status).toBe('absent');
      expect(end.procs.p1.status).toBe('running');
    }
  });

  it('the child runs on CPU 0 on one core and on CPU 1 on two', () => {
    const where = (cores: Cores) =>
      build(runProgram, 'shell', cores).find((s) => s.state.procs.p2.status === 'running')!.state
        .procs.p2.cpu;
    expect(where(1)).toBe(0);
    expect(where(2)).toBe(1);
  });
});

describe('press a key', () => {
  it('a letter never wakes cat; Enter wakes it and it prints the line', () => {
    for (const cores of CORES) {
      const key = build(keyPress, 'key', cores);
      expect(key.every((s) => s.state.procs.p1.status === 'waiting')).toBe(true);
      const enter = build(keyPress, 'enter', cores);
      const wake = msgIndex(enter, labeled('wake_up'));
      const write = msgIndex(enter, labeled('write('));
      expect(wake).toBeGreaterThan(0);
      expect(write).toBeGreaterThan(wake);
      expect(enter.at(-1)!.state.procs.p1.status).toBe('waiting');
    }
  });
});

describe('access memory', () => {
  it('a TLB hit stays inside the CPU; a TLB miss walks the page table without the kernel', () => {
    for (const cores of CORES) {
      const hit = build(memoryAccess, 'tlbHit', cores);
      expect(hit.every((s) => !s.state.message?.path.includes('bus'))).toBe(true);
      const miss = build(memoryAccess, 'tlbMiss', cores);
      expect(miss.every((s) => s.state.cpus[0]!.mode === 'user')).toBe(true);
      expect(miss.some((s) => s.state.message?.path.includes('ram.pc'))).toBe(true);
    }
  });

  it('a page fault enters the kernel, sleeps for the SSD, updates the PTE and retries', () => {
    for (const cores of CORES) {
      const t = build(memoryAccess, 'fault', cores);
      const pf = msgIndex(t, labeled('#PF'));
      const dma = msgIndex(t, labeled('DMA'));
      const pte = msgIndex(t, labeled('PTE: present'));
      const retry = msgIndex(t, labeled('retry'));
      expect(0 < pf && pf < dma && dma < pte && pte < retry).toBe(true);
      expect(t[pf]!.state.cpus[0]!.mode).toBe('kernel');
      expect(t[dma]!.state.procs.p1.status).toBe('waiting');
      expect(t[retry]!.state.cpus[0]!.mode).toBe('user');
    }
  });
});

describe('timer interrupt', () => {
  it('the timer interrupt never crosses the bus', () => {
    for (const variant of timer.variants) {
      for (const cores of CORES) {
        const t = build(timer, variant, cores);
        const fire = t.find((s) => s.state.message?.path[0] === 'cpu0.timer')!;
        expect(fire.state.message!.path).not.toContain('bus');
      }
    }
  });

  it('“continue” returns to P1; “switch” saves P1 and runs the next process', () => {
    for (const cores of CORES) {
      const keep = build(timer, 'continue', cores).at(-1)!.state;
      expect(keep.procs.p1.status).toBe('running');
      expect(keep.cpus[0]!.running).toBe('run.p1');
      const sw = build(timer, 'switch', cores);
      const end = sw.at(-1)!.state;
      const next = cores === 1 ? 'p2' : 'p3';
      expect(end.procs.p1.status).toBe('ready');
      expect(end.procs[next].status).toBe('running');
      expect(end.cpus[0]!.running).toBe(`run.${next}`);
      expect(msgIndex(sw, labeled('save'))).toBeLessThan(msgIndex(sw, labeled('restore')));
    }
  });

  it('a whole tick uses up the slice: “continue” also sets the flag and re-picks P1 (Fix10 M-timer-01)', () => {
    for (const cores of CORES) {
      const t = build(timer, 'continue', cores);
      const tick = t.find((x) => x.narration.key === 'tm.tick.continue')!.state;
      expect(tick.code[0]).toEqual([{ listing: 'timerKernel', marks: ['tick', 'flag'] }]);
      const repick = t.findIndex((x) => x.narration.key === 'tm.repick');
      expect(repick).toBeGreaterThan(t.findIndex((x) => x.narration.key === 'tm.tick.continue'));
      expect(repick).toBeLessThan(t.findIndex((x) => x.narration.key === 'tm.return'));
      expect(t[repick]!.state.code[0]).toEqual([
        { listing: 'timerKernel', marks: ['check', 'pick'] },
      ]);
      expect(t.at(-1)!.state.counters.contextSwitch).toBe(0);
    }
  });

  it('dual core: CPU 1 keeps running P2 throughout', () => {
    for (const variant of timer.variants) {
      for (const s of build(timer, variant, 2)) {
        expect(s.state.cpus[1]).toEqual({ mode: 'user', running: 'run.p2' });
      }
    }
  });
});

describe('counters and time', () => {
  const delta = (t: SystemTrace, i: number, k: keyof SystemState['counters']) =>
    t[i]!.state.counters[k] - (i > 0 ? t[i - 1]!.state.counters[k] : 0);

  it.each(all())(
    '$name: time only moves forward and counts are consistent with messages',
    ({ trace }) => {
      trace.forEach((s, i) => {
        expect(s.state.stepNs).toBeGreaterThanOrEqual(0);
        expect(s.state.timeNs).toBeCloseTo(
          (i > 0 ? trace[i - 1]!.state.timeNs : 0) + s.state.stepNs,
        );
        for (const k of Object.keys(s.state.counters) as (keyof SystemState['counters'])[]) {
          expect(delta(trace, i, k), `${k} step ${i + 1}`).toBeGreaterThanOrEqual(0);
        }
        // an interrupt is the step's message, or an inter-processor interrupt the narration names
        // (waking a halted CPU alongside another message, Fix10 U14)
        if (delta(trace, i, 'interrupt') > 0 && s.state.message?.kind !== 'interrupt')
          expect(strings.en[s.narration.key], `step ${i + 1}`).toContain(
            'inter-processor interrupt (IPI)',
          );
        if (s.state.message?.label.startsWith('#PF')) expect(delta(trace, i, 'exception')).toBe(1);
        if (s.state.message?.label.startsWith('DMA'))
          expect(delta(trace, i, 'dmaBytes')).toBeGreaterThan(0);
        if (s.state.message?.label.startsWith('copy_to_user')) {
          expect(delta(trace, i, 'copyBytes')).toBeGreaterThan(0);
        }
      });
    },
  );

  it('read a file: the miss costs a disk round trip, the hit only a system call', () => {
    const miss = build(readFile, 'miss', 1).at(-1)!.state;
    expect(miss.counters).toMatchObject({
      syscall: 1,
      contextSwitch: 2,
      interrupt: 1,
      diskIo: 1,
      dmaBytes: 4096,
      copyBytes: 4096,
    });
    const hit = build(readFile, 'hit', 1).at(-1)!.state;
    expect(hit.counters).toMatchObject({ syscall: 1, modeSwitch: 2, contextSwitch: 0, diskIo: 0 });
    expect(miss.timeNs).toBeGreaterThan(20 * hit.timeNs);
  });

  it('dual core: sleeping switches CPU 0 to its idle task and back', () => {
    expect(build(readFile, 'miss', 2).at(-1)!.state.counters.contextSwitch).toBe(2);
    const t = build(readFile, 'miss', 2);
    expect(t.some((s) => s.state.tasks[0] === 'idle')).toBe(true);
    expect(t.every((s) => s.state.tasks[1] === 'p2')).toBe(true);
  });

  it('timer: switching costs one context switch, staying costs none', () => {
    expect(build(timer, 'switch', 1).at(-1)!.state.counters.contextSwitch).toBe(1);
    expect(build(timer, 'continue', 1).at(-1)!.state.counters.contextSwitch).toBe(0);
    for (const v of timer.variants) {
      expect(build(timer, v, 1).at(-1)!.state.counters.modeSwitch).toBe(2);
    }
  });

  it('boot: a blocking syscall that causes a switch is not counted twice, on any core count', () => {
    // fork, execve, mount, execve, epoll_wait, write: each enters and leaves the kernel once,
    // plus /init's first return to user mode.
    for (const cores of [1, 2] as const) {
      const end = build(boot, 'uefi', cores).at(-1)!.state.counters;
      expect(end, `${cores} cores`).toMatchObject({ syscall: 6, modeSwitch: 13 });
    }
  });

  it('a TLB hit is orders of magnitude faster than a page fault', () => {
    const hit = build(memoryAccess, 'tlbHit', 1).at(-1)!.state.timeNs;
    const fault = build(memoryAccess, 'fault', 1).at(-1)!.state.timeNs;
    expect(hit).toBeLessThan(5);
    expect(fault / hit).toBeGreaterThan(1000);
  });

  it('every scenario lists commands to observe it on Linux', () => {
    for (const sc of SCENARIOS) {
      expect(sc.observe.length, sc.id).toBeGreaterThanOrEqual(3);
      for (const o of sc.observe) expect(strings.en[o.desc], o.desc).toBeTypeOf('string');
    }
  });
});

describe('process control blocks', () => {
  it.each(all())(
    '$name: a process sleeps on something exactly while it is waiting',
    ({ trace }) => {
      for (const [i, step] of trace.entries()) {
        for (const [id, p] of Object.entries(step.state.procs)) {
          expect(p.waitOn !== undefined, `step ${i + 1} ${id} ${p.status}`).toBe(
            p.status === 'waiting',
          );
          if (p.waitOn) expect(strings.en[p.waitOn]).toBeTypeOf('string');
          if (p.status !== 'absent') expect(p.pid, id).toBeGreaterThan(0);
        }
        // PIDs are unique among live processes.
        const pids = Object.values(step.state.procs)
          .filter((p) => p.status !== 'absent')
          .map((p) => p.pid);
        expect(new Set(pids).size).toBe(pids.length);
      }
    },
  );

  it('the child of fork has the shell as parent and gets a new address space on exec', () => {
    const t = build(runProgram, 'shell', 1);
    const created = t.find((s) => s.state.procs.p2.status === 'new')!.state;
    expect(created.procs.p2.ppid).toBe(created.procs.p1.pid);
    const end = t.findIndex((s) => s.state.procs.p2.label === 'prog.hello');
    expect(t[end]!.state.procs.p2.cr3).not.toBe(t[end - 1]!.state.procs.p2.cr3);
  });

  it('read advances the file offset; the NVMe queues fill and drain', () => {
    const t = build(readFile, 'miss', 1);
    expect(t[0]!.state.procs.p1.fds).toContain('3 → notes.txt (pos 0)');
    expect(t.at(-1)!.state.procs.p1.fds).toContain('3 → notes.txt (pos 4096)');
    expect(t.some((s) => (s.state.queues['nvme.sq'] ?? []).length > 0)).toBe(true);
    expect(t.at(-1)!.state.queues).toEqual({ 'nvme.sq': [], 'nvme.cq': [] });
  });

  it('timer: the tick charges P1 4 ms, and switching picks the lower vruntime', () => {
    for (const v of timer.variants) {
      const t = build(timer, v, 1);
      const before = t[0]!.state.procs.p1.vruntimeMs!;
      const after = t.at(-1)!.state.procs.p1.vruntimeMs!;
      expect(after - before).toBe(4);
      const p2 = t.at(-1)!.state.procs.p2.vruntimeMs!;
      // Switch when the other task is now behind P1; keep running otherwise.
      expect(v === 'switch').toBe(p2 < after);
    }
  });
});

describe('CPU registers, code and call stacks', () => {
  const isUser = (a: string) => /^0x(7f|5[0-9a-f]|4[0-9a-f]{5}\b)/.test(a);
  const isKernel = (a: string) => a.startsWith('0xffffffff8');

  it.each(all())('$name: registers agree with the CPU mode', ({ trace }) => {
    for (const [i, step] of trace.entries()) {
      step.state.cpus.forEach((c, n) => {
        const r = step.state.regs[n]!;
        const where = `step ${i + 1} CPU ${n} (${c.mode}, ${c.running}): rip ${r.rip}`;
        if (c.mode === 'off') expect(r.rip, where).toBe('—');
        if (c.mode === 'user') {
          expect(isUser(r.rip), where).toBe(true);
          expect(r.rsp.startsWith('0x7ff'), `${where} rsp ${r.rsp}`).toBe(true);
          expect(r.rflags, where).toContain('IF');
        }
        if (c.mode === 'kernel' || c.mode === 'idle') expect(isKernel(r.rip), where).toBe(true);
        if (c.mode === 'firmware') expect(isKernel(r.rip) || isUser(r.rip), where).toBe(false);
        // Hard-IRQ handlers run with interrupts disabled.
        if (c.running === 'run.isr') expect(r.rflags, where).not.toContain('IF');
        // Top of call stack agrees with the symbol in RIP.
        const sym = /<([^+>]+)/.exec(r.rip)?.[1];
        const top = step.state.stack[n]?.[0];
        if (sym && top) expect(top, where).toBe(sym);
        // A CPU running a specific process must have that process in 'running' state on that CPU.
        for (const pid of ['p1', 'p2', 'p3'] as const) {
          if (c.running === `run.${pid}` || c.running === `run.${pid}k`) {
            expect(step.state.procs[pid].status, where).toBe('running');
            expect(step.state.procs[pid].cpu, where).toBe(n);
          }
        }
        // In user mode, RIP must lie inside an executable VM region and RSP inside a stack region.
        const task = step.state.tasks[n];
        if (
          c.mode === 'user' &&
          (task === 'p1' || task === 'p2' || task === 'p3') &&
          step.state.procs[task].vm
        ) {
          const vm = step.state.procs[task].vm!;
          const ip = BigInt(r.rip.split(' ')[0]!);
          const sp = BigInt(r.rsp.split(' ')[0]!);
          expect(
            vm.some((v) => v.perm.includes('x') && ip >= BigInt(v.start) && ip < BigInt(v.end)),
            `${where}: user RIP outside r-x VM region`,
          ).toBe(true);
          expect(
            vm.some(
              (v) => v.name.includes('[stack') && sp >= BigInt(v.start) && sp <= BigInt(v.end),
            ),
            `${where}: user RSP ${r.rsp} outside [stack] VM region`,
          ).toBe(true);
        }
      });
      // Saved pt_regs of any live process with a VM must also point inside its r-x and [stack] regions.
      for (const pid of ['p1', 'p2', 'p3'] as const) {
        const pt = step.state.ptRegs[pid];
        const p = step.state.procs[pid];
        if (pt && p.status !== 'absent' && p.vm) {
          const ip = BigInt(pt.rip.split(' ')[0]!);
          const sp = BigInt(pt.rsp.split(' ')[0]!);
          expect(
            p.vm.some((v) => v.perm.includes('x') && ip >= BigInt(v.start) && ip < BigInt(v.end)),
            `step ${i + 1} ${pid} ptRegs.rip ${pt.rip} outside r-x VM region`,
          ).toBe(true);
          expect(
            p.vm.some(
              (v) => v.name.includes('[stack') && sp >= BigInt(v.start) && sp <= BigInt(v.end),
            ),
            `step ${i + 1} ${pid} ptRegs.rsp ${pt.rsp} outside [stack] VM region`,
          ).toBe(true);
        }
      }
    }
  });

  it.each(all())('$name: code views point at existing listings and marks', ({ trace }) => {
    for (const [i, step] of trace.entries()) {
      step.state.code.forEach((refs, n) => {
        if (step.state.cpus[n]!.mode !== 'off') {
          expect(refs.length, `step ${i + 1} CPU ${n}`).toBeGreaterThan(0);
          expect(step.state.stack[n]!.length, `step ${i + 1} CPU ${n} stack`).toBeGreaterThan(0);
        }
        for (const ref of refs) {
          const listing = LISTINGS[ref.listing];
          expect(listing, ref.listing).toBeDefined();
          for (const m of ref.marks) {
            expect(listing.code.marks[m], `step ${i + 1}: ${ref.listing}#${m}`).toBeDefined();
          }
        }
      });
      expect(step.state.focus).toBeLessThan(step.state.cores);
    }
  });

  it('every listing mark is used by some step', () => {
    const used = new Set<string>();
    for (const { trace } of all()) {
      for (const s of trace)
        for (const refs of s.state.code)
          for (const r of refs) {
            for (const m of r.marks) used.add(`${r.listing}#${m}`);
          }
    }
    const unused = Object.entries(LISTINGS).flatMap(([id, l]) =>
      Object.keys(l.code.marks)
        .map((m) => `${id}#${m}`)
        .filter((k) => !used.has(k)),
    );
    expect(unused).toEqual([]);
  });

  it('a system call loads RAX with the call number; the return leaves the result there', () => {
    const t = build(readFile, 'hit', 1);
    expect(t[1]!.state.regs[0]!.rax).toContain('SYS_read');
    expect(t.at(-1)!.state.regs[0]!.rax).toContain('4096');
    const pf = build(memoryAccess, 'fault', 1).find((s) =>
      s.state.message?.label.startsWith('#PF'),
    )!;
    expect(pf.state.regs[0]!.cr2).toContain('0x7f3a1c2a1008');
  });
});

describe('memory panel data', () => {
  it.each(all())('$name: frames, regions and PTEs are well-formed', ({ trace }) => {
    for (const [i, step] of trace.entries()) {
      const s = step.state;
      for (const f of s.frames) {
        expect(strings.en[f.use], `step ${i + 1} ${f.pfn}`).toBeTypeOf('string');
        expect(placeholders(strings.en[f.use])).toEqual(Object.keys(f.params ?? {}).sort());
      }
      for (const p of Object.values(s.procs)) {
        for (const r of p.vm ?? []) expect(BigInt(r.start) < BigInt(r.end), r.name).toBe(true);
      }
      if (s.message?.label.startsWith('#PF')) expect(s.pte?.bits.P, `step ${i + 1}`).toBe(false);
      if (s.pte?.bits.P) expect(s.pte.pfn).toMatch(/^0x[0-9a-f]+$/);
      s.tlb.forEach((entries, n) => {
        if (s.cpus[n]!.mode === 'off') expect(entries).toEqual([]);
      });
    }
  });

  it('a fixed page fault leaves a present PTE and a TLB entry for the new frame', () => {
    const end = build(memoryAccess, 'fault', 1).at(-1)!.state;
    expect(end.pte).toMatchObject({ pfn: '0x3c1', bits: { P: true, US: true, NX: true } });
    expect(end.tlb[0]).toContainEqual(
      expect.objectContaining({ vpn: '0x7f3a1c2a1', pfn: '0x3c1' }),
    );
    const hello = build(runProgram, 'shell', 1);
    const map = hello.find((s) => s.state.message?.label === 'filemap_map_pages()')!.state;
    expect(map.pte?.bits).toMatchObject({ P: true, RW: false, NX: false });
  });

  it('pt_regs holds the user state while a task is in the kernel', () => {
    const t = build(readFile, 'hit', 1);
    const trap = t.findIndex((s) => s.state.message?.label === 'syscall');
    const ret = t.findIndex((s) => s.state.message?.label.startsWith('sysret'));
    // SYSCALL saves the address after itself: exactly where sysret resumes the task.
    expect(t[trap]!.state.ptRegs.p1).toMatchObject({
      rip: t[ret]!.state.regs[0]!.rip,
      rsp: t[ret]!.state.regs[0]!.rsp,
    });
    expect(t.at(-1)!.state.ptRegs.p1).toBeUndefined();
    // A task that sleeps in the kernel keeps its saved user state.
    const miss = build(readFile, 'miss', 1);
    const asleep = miss.find((s) => s.state.procs.p1.status === 'waiting')!.state;
    expect(asleep.ptRegs.p1).toBeDefined();
  });

  it.each(all())(
    '$name: a live process has saved user state exactly while it is not running user code',
    ({ trace }) => {
      for (const [i, step] of trace.entries()) {
        const s = step.state;
        for (const [id, p] of Object.entries(s.procs) as [
          keyof typeof s.procs,
          typeof s.procs.p1,
        ][]) {
          if (p.status === 'absent' || p.status === 'terminated' || p.status === 'new') continue;
          const inUser = p.status === 'running' && s.cpus[p.cpu]!.mode === 'user';
          expect(!!s.ptRegs[id], `step ${i + 1} ${id} (${p.status})`).toBe(!inUser);
        }
      }
    },
  );

  it.each(all())('$name: every system call enters and leaves the kernel', ({ trace }) => {
    const end = trace.at(-1)!.state;
    const inKernel = Object.values(end.procs).filter(
      (p) => p.status === 'waiting' || (p.status === 'running' && end.cpus[p.cpu]!.mode !== 'user'),
    ).length;
    // Exceptions are left out: a page fault raised by kernel code costs no mode switch.
    const entries = end.counters.syscall;
    expect(end.counters.modeSwitch).toBeGreaterThanOrEqual(2 * entries - inKernel);
  });

  it('a kernel worker thread is its own task: switching to it is a context switch', () => {
    const t = build(keyPress, 'key', 1);
    const work = t.find((s) => s.state.cpus[0]!.running === 'run.kworker')!.state;
    expect(work.tasks[0]).toBe('kworker');
    expect(work.procs.p2.status).toBe('ready');
    expect(t.at(-1)!.state.counters.contextSwitch).toBe(2);
  });

  it('timer: PCID-tagged TLB entries of the next process survive the switch', () => {
    const end = build(timer, 'switch', 1).at(-1)!.state;
    expect(end.tlb[0]!.filter((e) => e.pcid === 1).length).toBeGreaterThan(0);
    expect(end.tlb[0]!.filter((e) => e.pcid === 2).length).toBeGreaterThan(1);
  });
});

describe('content review regressions', () => {
  it.each(all())('$name: MSI interrupts from the SSD bypass the I/O APIC', ({ trace }) => {
    for (const s of trace) {
      const m = s.state.message;
      if (m?.kind === 'interrupt' && (m.path[0] === 'disk' || m.path[0] === 'nic')) {
        expect(m.path).not.toContain('intc');
      }
    }
  });

  it('waitpid() returns the child PID, not the status', () => {
    const t = build(runProgram, 'shell', 1);
    const reap = t.find((s) => s.state.message?.label.startsWith('waitpid() →'))!.state;
    expect(reap.message!.label).toContain(String(t[2]!.state.procs.p2.pid));
  });

  it('single core: P2 waits in the ready queue while the TTY worker runs', () => {
    for (const v of keyPress.variants) {
      for (const s of build(keyPress, v, 1)) {
        if (s.state.cpus[0]!.running === 'run.kworker')
          expect(s.state.procs.p2.status).toBe('ready');
      }
    }
  });

  it('after execve, the child’s pt_regs point at the new image, not at bash', () => {
    for (const cores of CORES) {
      const t = build(runProgram, 'shell', cores);
      const at = (key: string) => t.find((x) => x.narration.key === key)!.state.ptRegs.p2;
      for (const key of ['rp.load', 'rp.fault']) {
        expect(at(key)?.rip, `${cores}:${key}`).toContain('_start');
        expect(at(key)?.rsp, `${cores}:${key}`).toBe('0x7ffd3c18e6f0');
      }
    }
  });
});

describe('new scenarios: lock contention, network packet, vm vs container', () => {
  it('lock contention: futex puts T2 to sleep and wakes it; spinlock busy-waits without sleeping', () => {
    const fut = build(lockContention, 'futex', 2);
    expect(fut.some((s) => s.state.procs.p2.status === 'waiting')).toBe(true);
    expect(fut.at(-1)!.state.procs.p2.status).toBe('running');
    const spin = build(lockContention, 'spinlock', 2);
    expect(spin.some((s) => s.state.procs.p2.status === 'waiting')).toBe(false);
    expect(spin.at(-1)!.state.procs.p2.status).toBe('running');
  });

  it('network packet: blocking uses NIC DMA + MSI-X bypass of I/O APIC; ready skips DMA', () => {
    const blk = build(networkPacket, 'blocking', 1);
    expect(
      blk.some((s) => s.state.message?.path[0] === 'nic' && s.state.counters.dmaBytes > 0),
    ).toBe(true);
    expect(blk.at(-1)!.state.counters.copyBytes).toBe(1460);
    const rdy = build(networkPacket, 'ready', 1);
    expect(rdy.at(-1)!.state.counters.diskIo).toBe(0);
    expect(rdy.at(-1)!.state.counters.interrupt).toBe(0);
    expect(rdy.at(-1)!.state.counters.copyBytes).toBe(1460);
  });

  it('container vs VM: container stays in one kernel; VM incurs VM Exit and EPT walk', () => {
    const ctr = build(vmVsContainer, 'container', 1);
    expect(ctr.at(-1)!.state.counters.syscall).toBeGreaterThan(0);
    expect(ctr.at(-1)!.state.counters.exception).toBe(0);
    const vmTrace = build(vmVsContainer, 'vm', 1);
    expect(vmTrace.some((s) => s.state.message?.label.startsWith('VM exit'))).toBe(true);
    expect(vmTrace.at(-1)!.state.counters.tlbMiss).toBeGreaterThan(0);
    // Guest code runs in VMX non-root mode; a VM exit is neither a page fault nor a system call.
    expect(vmTrace[0]!.state.cpus[0]!.mode).toBe('guest');
    expect(vmTrace.at(-1)!.state.counters).toMatchObject({ exception: 0, syscall: 0 });
  });
});

describe('display & focus regressions', () => {
  it('routes intra-CPU hops above the part boxes without cutting through them', () => {
    const pts = pathPoints(['cpu0.tlb', 'cpu0.cache', 'cpu0']);
    expect(pts.length).toBe(5);
    expect(pts.every(([, y]) => y >= 420 && y <= 443)).toBe(true);
  });

  it('tracks the active CPU in dual-core mode', () => {
    const rp = build(runProgram, 'shell', 2);
    expect(rp[6]!.state.focus).toBe(1); // rp.exec
    expect(rp[7]!.state.focus).toBe(1); // rp.load
    expect(rp[13]!.state.focus).toBe(0); // rp.back.2
    expect(rp[14]!.state.focus).toBe(0); // rp.done

    const fut = build(lockContention, 'futex', 2);
    expect(fut[4]!.state.focus).toBe(0); // lc.futex.run1.2
    expect(fut[5]!.state.focus).toBe(0); // lc.futex.wake.{1,2}

    const spin = build(lockContention, 'spinlock', 2);
    expect(spin[2]!.state.focus).toBe(0); // lc.spin.unlock.2

    const bt = build(boot, 'uefi', 2);
    expect(bt[6]!.state.focus).toBe(0); // boot.smp
  });

  it('does not cite multiprocessor-architecture on single-core lock-contention', () => {
    for (const v of lockContention.variants) {
      for (const s of build(lockContention, v, 1)) {
        expect(s.state.lessons).not.toContain('multiprocessor-architecture');
      }
    }
  });

  it('keeps RAM region labels, cells, and CPU mode pills within their SVG boxes in both locales', () => {
    const emWidth = (text: string) => {
      let ems = 0;
      for (const ch of text) {
        ems += /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]/.test(ch) ? 1 : 0.58;
      }
      return ems;
    };
    for (const locale of ['en', 'zh-TW'] as const) {
      const t = (k: StringKey, params?: Record<string, string | number>) => {
        let s: string = strings[locale][k];
        if (params) {
          for (const [a, b] of Object.entries(params)) s = s.replaceAll(`{${a}}`, String(b));
        }
        return s;
      };
      for (const { name, trace } of all()) {
        for (const [si, step] of trace.entries()) {
          const st = step.state;
          for (const id of RAM_IDS) {
            const w = BOXES[id].w;
            const nm = componentName(st, id, t);
            const nmFont = fitFont(nm, w - 10, 14);
            expect(emWidth(nm) * nmFont, `${locale} ${name}#${si + 1} ${id} "${nm}"`).toBeLessThan(
              w - 2,
            );
            const c = st.cells[id];
            if (c) {
              const ct = t(c.text, c.params);
              const cFont = fitFont(ct, w - 10, 14);
              expect(
                emWidth(ct) * cFont,
                `${locale} ${name}#${si + 1} ${id} cell "${ct}"`,
              ).toBeLessThan(w - 2);
            }
          }
          for (const cpu of st.cpus) {
            const m = t(`mode.${cpu.mode}`);
            const mFont = fitFont(m, BOXES.cpu0.w - 32, 15);
            expect(emWidth(m) * mFont, `${locale} ${name}#${si + 1} mode "${m}"`).toBeLessThan(
              BOXES.cpu0.w - 24,
            );
            // the “▶ running” label starts 12 units in and must end inside the box too
            const r = `▶ ${t(cpu.running)}`;
            const rFont = fitFont(r, BOXES.cpu0.w - 24, 15);
            expect(emWidth(r) * rFont, `${locale} ${name}#${si + 1} running "${r}"`).toBeLessThan(
              BOXES.cpu0.w - 12,
            );
          }
        }
      }
    }
  });
});

describe('batch 3 scenario accuracy regressions', () => {
  it('boot: aligns loader listing, /init VM mapping, ram.buf clear, agetty VM/regs, and epoll_wait pt_regs', () => {
    const t1 = build(boot, 'uefi', 1);
    const t2 = build(boot, 'uefi', 2);
    const at = (t: SystemTrace, key: string) => t.find((x) => x.narration.key === key)!.state;

    expect(at(t1, 'boot.kernel').code[0]).toEqual([{ listing: 'bootLoader', marks: ['kernel'] }]);
    const init = at(t1, 'boot.init');
    expect(init.procs.p1.vm?.[0]?.name).toBe('/init (initramfs)');
    expect(init.cells['ram.buf']?.text).toBe('cell.empty');

    const srv1 = at(t1, 'boot.services.1');
    expect(srv1.counters.contextSwitch).toBe(2);
    const srv2 = at(t2, 'boot.services.2');
    expect(srv2.code[1]).toEqual([{ listing: 'gettyC', marks: ['start'] }]);
    expect(srv2.regs[1]!.rdi).toBe('0x3 (argc)');

    const pr1 = at(t1, 'boot.prompt.1');
    expect(pr1.procs.p2.vm?.length).toBeGreaterThan(0);
    expect(pr1.ptRegs.p1?.rip).toContain('epoll_wait');
    expect(pr1.counters.syscall - srv1.counters.syscall).toBe(2);
  });

  it('run-program: tracks p2 CPU, execve pt_regs, clean fault regs, .rodata PTE/TLB, and exit PTE clear', () => {
    const t2 = build(runProgram, 'shell', 2);
    const at = (key: string) => t2.find((x) => x.narration.key === key)!.state;

    expect(at('rp.copy').procs.p2.cpu).toBe(0);
    expect(at('rp.exec').ptRegs.p2?.rip).toContain('execve');
    const fault = at('rp.fault');
    expect(fault.regs[1]!.rax).toBe('0x0');
    expect(fault.regs[1]!.rdi).toBe('0x0');

    const wr = at('rp.write');
    expect(wr.regs[1]!.cr2).toContain('0x498004');
    expect(wr.pte).toMatchObject({
      va: '0x498000',
      pfn: '0x1b7c5',
      bits: { P: true, RW: false, NX: true },
    });
    expect(wr.tlb[1]).toContainEqual({
      vpn: '0x498',
      pfn: '0x1b7c5',
      pcid: 5,
      what: 'hello .rodata',
    });
    expect(at('rp.exit').pte).toBeNull();
    // exit_mmap() flushes hello's translations; CPU 1 had only hello's.
    expect(at('rp.exit').tlb[1]).toEqual([]);
    expect(
      build(runProgram, 'shell', 1).find((x) => x.narration.key === 'rp.exit')!.state.tlb[0],
    ).toEqual([{ vpn: '0x55b4c6e04', pfn: '0x0a11f', pcid: 4, what: 'bash .text' }]);
  });

  it('run-program: execve enters user mode before the first instruction faults', () => {
    for (const cores of [1, 2] as const) {
      const t = build(runProgram, 'shell', cores);
      const i = t.findIndex((x) => x.narration.key === 'rp.entry');
      const ci = cores === 1 ? 0 : 1;
      expect(t[i - 1]!.narration.key).toBe('rp.load');
      expect(t[i]!.state.cpus[ci]!.mode).toBe('user');
      expect(t[i]!.state.regs[ci]!.rip).toContain('_start');
      expect(t[i + 1]!.narration.key).toBe('rp.fault');
      expect(t[i + 1]!.state.cpus[ci]!.mode).toBe('kernel');
      expect(t[i + 1]!.state.counters.modeSwitch - t[i]!.state.counters.modeSwitch).toBe(1);
    }
  });

  it('keeps cache lines 64-byte aligned and the VM exit reason out of RAX', () => {
    for (const sc of SCENARIOS)
      for (const variant of sc.variants)
        for (const cores of [1, 2] as const)
          for (const s of buildSystemTrace(sc, { cores, variant }))
            for (const list of s.state.cache)
              for (const l of list) expect(BigInt(l.addr.split(' ')[0]!) % 64n, l.addr).toBe(0n);
    const exit = build(vmVsContainer, 'vm', 1).find((x) => x.narration.key === 'vc.vm.exit')!;
    expect(exit.state.regs[0]!.rax).not.toMatch(/exit reason/);
  });

  it('key-press & read-file: clears stale regs/active intc, uses page-aligned BUF, and charges exit duration', () => {
    const kp1 = build(keyPress, 'enter', 1);
    const sw = kp1.find((x) => x.narration.key === 'key.switch.1')!.state;
    expect(sw.active).not.toContain('intc');
    expect(sw.regs[0]!.rax).toBe('0x0');
    expect(sw.regs[0]!.rdi).toMatch(/^0xffff/); // kernel mode: no note (Fix10 decision a)
    expect(kp1.find((x) => x.narration.key === 'key.done.enter.1')!.state.stepNs).toBeGreaterThan(
      0,
    );

    const rf1 = build(readFile, 'miss', 1);
    const cp = rf1.find((x) => x.narration.key === 'rf.copy')!.state;
    expect(cp.regs[0]!.rdi).toContain('0x7ffd5e3c1000');
    expect(cp.cache[0]![1]!.addr).toBe('0x1f2a0000 … +4 KiB');
  });

  it('memory-access & timer: clears PTE while sleeping, unlocks frame on IRQ, sets switch regs and player code', () => {
    const ma1 = build(memoryAccess, 'fault', 1);
    expect(ma1.find((x) => x.narration.key === 'mem.sleep.1')!.state.pte).toBeNull();
    expect(
      ma1
        .find((x) => x.narration.key === 'mem.dma')!
        .state.frames.some((f) => f.use === 'frame.locked'),
    ).toBe(true);
    expect(
      ma1
        .find((x) => x.narration.key === 'mem.irq')!
        .state.frames.some((f) => f.use === 'frame.locked'),
    ).toBe(false);
    const upd = ma1.find((x) => x.narration.key === 'mem.update.1')!.state;
    expect(upd.regs[0]!.rax).toBe('0x0');
    expect(upd.regs[0]!.rdi).toContain('0x7f3a1c2a1008');

    const tm1 = build(timer, 'switch', 1);
    const ld = tm1.find((x) => x.narration.key === 'tm.load')!.state;
    expect(ld.regs[0]!.rax).toContain('prev: P1');
    expect(ld.regs[0]!.rsi).toMatch(/^0xffff8880[0-9a-f]+$/);
    expect(tm1.find((x) => x.narration.key === 'tm.resume')!.state.code[0]).toContainEqual({
      listing: 'playerLoop',
      marks: ['mix'],
    });
    expect(tm1.find((x) => x.narration.key === 'tm.done.switch.1')!.state.code[0]).toEqual([
      { listing: 'playerLoop', marks: ['mix'] },
    ]);
  });

  it('lock-contention, network-packet & vm-vs-container: matches spinlock/futex, skb/RX empty, openat args, fd 2, and VM resume', () => {
    const spin = build(lockContention, 'spinlock', 2);
    expect(spin[0]!.state.procs.p1.vm?.some((r) => r.name.includes('spinlock s'))).toBe(true);
    expect(spin[0]!.state.procs.p1.vm?.some((r) => r.name.includes('mutex m'))).toBe(false);
    expect(spin[0]!.state.cache[0]![0]!.addr).toContain('spinlock s');

    const fut = build(lockContention, 'futex', 2);
    expect(fut[1]!.state.regs[1]!.rax).toContain('0x1');

    const blk = build(networkPacket, 'blocking', 1);
    const npCopy = blk.find((x) => x.narration.key === 'np.copy')!.state;
    expect(npCopy.cells['ram.pc']?.text).toBe('np.cell.empty');
    expect(npCopy.regs[0]!.rdi).toMatch(/^0xffff/);
    const rdy = build(networkPacket, 'ready', 1);
    expect(rdy.find((x) => x.narration.key === 'np.check.ready')!.state.code[0]).toEqual([
      { listing: 'netKernel', marks: ['empty'] },
    ]);

    const ctr = build(vmVsContainer, 'container', 1);
    expect(ctr[0]!.state.procs.p1.fds.some((f) => f.startsWith('2 →'))).toBe(true);
    expect(ctr[1]!.state.regs[0]!.rdi).toBe('0xffffffffffffff9c');

    const vmSt = build(vmVsContainer, 'vm', 1);
    expect(vmSt[0]!.state.labels.pcache).toBeUndefined();
    expect(vmSt.find((x) => x.narration.key === 'vc.vm.enter')!.state.code[0]).toContainEqual({
      listing: 'vmGuestC',
      marks: ['resume'],
    });
    expect(vmSt.at(-1)!.state.code[0]).toEqual([{ listing: 'vmGuestC', marks: ['resume'] }]);
  });
});

describe('Fix3 System in Motion regressions', () => {
  it('run-program, 2 cores: an idle CPU whose last process has exited shows the kernel page tables', () => {
    const t = build(runProgram, 'shell', 2);
    for (const step of t) {
      const st = step.state;
      for (let c = 0; c < st.cpus.length; c++)
        expect(cr3Of(st, c), `${step.narration.key} cpu${c}`).not.toMatch(/^—/);
    }
  });
  it('lock-contention: only the futex variant labels the kernel box as a futex wait queue', () => {
    const spin = build(lockContention, 'spinlock', 2)[0]!.state;
    const futex = build(lockContention, 'futex', 2)[0]!.state;
    expect(spin.labels.pcache).toBeUndefined();
    expect(futex.labels.pcache).toBe('lc.lbl.futex');
  });
  it('links two-dimensional page walks (EPT) to hardware-virtualization, not vm-memory (M-system-in-motion-01)', () => {
    for (const s of build(vmVsContainer, 'vm', 1)) {
      const lessons = s.state.lessons;
      if (s.narration.key === 'vc.vm.ept') {
        expect(lessons[0]).toBe('hardware-virtualization');
        expect(lessons).not.toContain('vm-memory');
      }
      if (s.narration.key === 'vc.done') expect(lessons).toContain('hardware-virtualization');
    }
  });
  it('only the reset-vector step runs firmware without page tables (real mode); the rest is long mode (M-system-in-motion-02)', () => {
    for (const cores of [1, 2] as const) {
      const fwSteps = build(boot, 'uefi', cores).filter(
        (s) => s.state.cpus[0]!.mode === 'firmware',
      );
      const real = fwSteps.filter((s) => !s.state.regs[0]?.cr3);
      expect(real.map((s) => s.state.regs[0]!.rip)).toEqual([
        expect.stringContaining('reset_vector'),
      ]);
    }
  });
});

// Fix4 L-system-in-motion-03: an interrupt from user mode showed the per-CPU IRQ stack in RSP;
// since Linux 5.12 it stays on the task's (empty) kernel stack.
describe('interrupt stacks', () => {
  const isIrqStack = (rsp: string, cpu: number) => rsp === irqStack(cpu);
  it('only an interrupt of kernel code (e.g. the idle task) runs on the per-CPU IRQ stack', () => {
    let fromUser = 0;
    for (const { name, trace } of all())
      trace.forEach((st, i) => {
        st.state.regs.forEach((r, c) => {
          if (i === 0 || !isIrqStack(r.rsp, c) || isIrqStack(trace[i - 1]!.state.regs[c]!.rsp, c))
            return;
          expect(trace[i - 1]!.state.cpus[c]!.mode, `${name} step ${i + 1} cpu${c}`).not.toBe(
            'user',
          );
        });
        // the handler steps entered from user mode use the interrupted task's kernel stack
        st.state.cpus.forEach((cpu, c) => {
          const prev = trace[i - 1]?.state;
          if (!prev || prev.cpus[c]!.mode !== 'user' || cpu.running !== 'run.isr') return;
          const pid = prev.procs[prev.tasks[c] as 'p1']?.pid;
          expect(st.state.regs[c]!.rsp, `${name} step ${i + 1}`).toBe(kstack(pid!, 1));
          fromUser++;
        });
      });
    expect(fromUser).toBeGreaterThan(0);
  });
});

// Fix4 L-system-in-motion-04: libc's write+20 and epoll_wait+20 were the same address.
describe('symbol addresses', () => {
  it('no two functions share a start address', () => {
    const start = new Map<bigint, string>();
    const clash: string[] = [];
    const note = (v: string | undefined) => {
      const m = v?.match(/^0x([0-9a-f]+) <([\w.]+)\+(\d+)>$/);
      if (!m) return;
      const at = BigInt(`0x${m[1]}`) - BigInt(m[3]!);
      const had = start.get(at);
      if (had && had !== m[2]) clash.push(`${had} / ${m[2]} @ 0x${at.toString(16)}`);
      start.set(at, m[2]!);
    };
    for (const { trace } of all())
      for (const st of trace) {
        for (const r of st.state.regs) note(r.rip);
        for (const p of Object.values(st.state.ptRegs)) note(p?.rip);
      }
    expect(start.size).toBeGreaterThan(20);
    expect([...new Set(clash)]).toEqual([]);
  });
});

// Fix4 L-system-in-motion-06: the step that highlights nvme_sq_copy_cmd() showed an empty SQ; the
// entry appeared one step later.
describe('NVMe submission queue', () => {
  it('the command is in the SQ in the step that copies it there', () => {
    let seen = 0;
    for (const { name, trace } of all())
      for (const st of trace)
        if (
          st.state.code.some((refs) =>
            refs.some((r) => r.listing === 'nvme' && r.marks.includes('cmd')),
          )
        ) {
          expect(st.state.queues['nvme.sq']?.length, name).toBeGreaterThan(0);
          seen++;
        }
    expect(seen).toBeGreaterThan(0);
    expect(strings.en['rf.queue']).toMatch(/submission queue/);
    expect(strings.en['rf.doorbell']).not.toMatch(/writes a read command/);
  });
});

// Fix4 L-system-in-motion-07: new TLB entries and cache lines appeared without a TLB / cache miss
// being counted anywhere in the scenario.
describe('miss counters', () => {
  it('every TLB entry and cache line a scenario adds is backed by a counted miss', () => {
    const bad: string[] = [];
    const additions = <E>(
      before: readonly (readonly E[])[],
      after: readonly (readonly E[])[],
      key: (e: E) => string,
    ) =>
      after.reduce((n, list, c) => {
        const had = new Set((before[c] ?? []).map(key));
        return n + list.filter((e) => !had.has(key(e))).length;
      }, 0);
    for (const { name, trace } of all()) {
      let tlb = 0;
      let cache = 0;
      trace.forEach((st, i) => {
        if (i === 0) return;
        const b = trace[i - 1]!.state;
        tlb += additions(b.tlb, st.state.tlb, (e) => e.vpn);
        cache += additions(b.cache, st.state.cache, (l) => l.addr);
      });
      const end = trace.at(-1)!.state.counters;
      if (end.tlbMiss < tlb) bad.push(`${name}: ${tlb} TLB entries, ${end.tlbMiss} misses`);
      if (end.cacheMiss < cache) bad.push(`${name}: ${cache} cache lines, ${end.cacheMiss} misses`);
    }
    expect(bad).toEqual([]);
  });
});

describe('Fix6 System in Motion regressions', () => {
  it('run-program: execve() is never said to return', () => {
    for (const loc of ['en', 'zh-TW'] as const) {
      const text = runProgramStrings[loc]['rp.entry'];
      expect(text).not.toMatch(/^`execve\(\)` (returns|返回)/);
      expect(text).toMatch(/does not return|不會回到/);
    }
  });
  it('network-packet: tcp_recvmsg() returns the bytes copied, and the hard IRQ is shorter than the softirq', () => {
    const src = LISTINGS.netKernel.code.code;
    expect(src).not.toMatch(/return len;/);
    expect(src).toMatch(/return n;/);
    for (const cores of [1, 2] as const) {
      const t = build(networkPacket, 'blocking', cores);
      const ns = (k: string) => t.find((x) => x.narration.key === k)?.state.stepNs;
      expect(ns('np.napi')).toBeDefined();
      expect(ns('np.napi')!).toBeLessThan(ns('np.wake')!);
    }
  });
  it('vm-vs-container: the VM exit is not badged as an interrupt or exception', () => {
    for (const cores of [1, 2] as const) {
      const exits = build(vmVsContainer, 'vm', cores).filter((s) =>
        s.state.message?.label.startsWith('VM exit'),
      );
      expect(exits.length).toBeGreaterThan(0);
      for (const e of exits) expect(e.state.message!.kind).not.toBe('interrupt');
    }
  });
});

describe('Fix7: vm-vs-container', () => {
  it('clears the guest PTE once the VM exits to the host kernel', () => {
    for (const cores of [1, 2] as const) {
      const t = build(vmVsContainer, 'vm', cores);
      const at = (key: string) => t.find((x) => x.narration.key === key)!.state;
      expect(at('vc.vm.ept').pte?.va, `${cores}`).toContain('guest VA');
      for (const key of ['vc.vm.exit', 'vc.vm.handle'])
        expect(at(key).pte, `${key} ${cores}`).toBeNull();
    }
  });
});

describe('Fix8 scenario details', () => {
  it('np.copy shows skb_copy_datagram_iter’s offset and iterator arguments', () => {
    for (const v of networkPacket.variants)
      for (const cores of CORES) {
        const s = build(networkPacket, v, cores).find((x) => x.narration.key === 'np.copy')!;
        expect(s.state.regs[0]!.rsi, `${v}:${cores}`).toBe('0x0');
        expect(s.state.regs[0]!.rdx, `${v}:${cores}`).toMatch(/^0xffff/);
      }
  });
});

describe('Fix8 CR2', () => {
  it('CR2 keeps the last faulting address: it never drops back to 0x0', () => {
    for (const sc of SCENARIOS)
      for (const v of sc.variants)
        for (const cores of CORES) {
          const t = buildSystemTrace(sc, { cores, variant: v });
          t.forEach((s, i) => {
            if (i === 0) return;
            s.state.regs.forEach((r, c) => {
              const before = t[i - 1]!.state.regs[c]!.cr2;
              if (before !== '0x0' && before !== '—')
                expect(r.cr2, `${sc.id}:${v}:${cores}:${s.narration.key}:cpu${c}`).not.toBe('0x0');
            });
          });
        }
  });
});

describe('Fix10 IPIs', () => {
  it('waking a halted CPU on two cores counts an inter-processor interrupt', () => {
    const step = (sc: typeof timer, v: string, key: string) => {
      const t = build(sc as never, v as never, 2);
      const i = t.findIndex((x) => x.narration.key === key);
      return t[i]!.state.counters.interrupt - t[i - 1]!.state.counters.interrupt;
    };
    expect(step(runProgram as never, 'shell', 'rp.enqueue.2')).toBe(1);
    expect(step(runProgram as never, 'shell', 'rp.back.2')).toBe(1);
    expect(step(lockContention as never, 'futex', 'lc.futex.wake.2')).toBe(1);
  });
});

describe('Fix10 boot', () => {
  it('firmware and boot loader run with IF = 1; only the reset state has RFLAGS 0x2', () => {
    const t = build(boot, 'uefi', 1);
    const at = (key: string) => t.find((x) => x.narration.key === key)!.state.regs[0]!.rflags;
    expect(at('boot.power.1')).toBe('0x2');
    for (const key of ['boot.post', 'boot.loader', 'boot.kernel'])
      expect(at(key), key).toContain('IF');
  });

  it('PID 1 is the ancestor of nearly every user-space process, not of kernel threads', () => {
    expect(strings.en['boot.init']).toContain('kthreadd');
  });

  it('CPU 1 idles on its own stack, not on CPU 0’s init_task stack', () => {
    for (const s of build(boot, 'uefi', 2))
      if (s.state.cpus[1]!.mode === 'idle')
        expect(s.state.regs[1]!.rsp).not.toBe('0xffffffff82a03ea8');
  });
});

describe('Fix10 memory access', () => {
  it('the cache line that misses is the last-level PTE line; a swapped-in page is mapped writable', () => {
    for (const cores of CORES) {
      const t = build(memoryAccess, 'fault', cores);
      const walk = t.find((x) => x.narration.key === 'mem.walk')!.state;
      expect(walk.cache[0]![0]!.what).toMatch(/^PTE line/);
      const upd = t.find((x) => x.narration.key.startsWith('mem.update'))!.state;
      expect(upd.pte!.bits.RW).toBe(true);
      expect(upd.pte!.bits.D).toBe(false); // a read fault does not dirty it
    }
  });
});

describe('Fix10 registers in the kernel', () => {
  it('RDI, RSI and RDX carry no notes in kernel or idle mode (owner decision a)', () => {
    for (const sc of SCENARIOS)
      for (const v of sc.variants)
        for (const cores of CORES)
          for (const s of buildSystemTrace(sc, { cores, variant: v }))
            s.state.cpus.forEach((c, i) => {
              if (c.mode !== 'kernel' && c.mode !== 'idle') return;
              const r = s.state.regs[i]!;
              for (const v2 of [r.rdi, r.rsi, r.rdx])
                expect(v2, `${sc.id}:${v}:${cores}:${s.narration.key}:cpu${i}`).not.toMatch(/\)$/);
            });
  });
});

describe('Fix9 scenario details', () => {
  it('echo_char(c, tty): RDI is the character, RSI the tty', () => {
    for (const v of keyPress.variants)
      for (const cores of CORES) {
        const s = build(keyPress, v, cores).find((x) =>
          x.state.regs[0]!.rip?.includes('<echo_char+'),
        )!;
        expect(s.state.regs[0]!.rdi, `${v}:${cores}`).toMatch(/^0x(69|0a)$/);
        expect(s.state.regs[0]!.rsi, `${v}:${cores}`).toMatch(/^0xffff/);
      }
  });

  it('a user buffer on the stack lies above the RSP of the call that fills it', () => {
    for (const sc of SCENARIOS)
      for (const v of sc.variants)
        for (const cores of CORES)
          for (const s of buildSystemTrace(sc, { cores, variant: v }))
            s.state.regs.forEach((r, c) => {
              const buf = [r.rdi, r.rsi].find((x) => x?.endsWith('(buf)'));
              const sp = r.rsp?.split(' ')[0];
              if (!buf || !sp?.startsWith('0x7ff')) return;
              const where = `${sc.id}:${v}:${cores}:${s.narration.key}:cpu${c}`;
              expect(BigInt(buf.split(' ')[0]!) > BigInt(sp), where).toBe(true);
            });
  });

  it('a program that has not run yet (at _start+0 after execve) has RFLAGS = IF only', () => {
    for (const sc of SCENARIOS)
      for (const v of sc.variants)
        for (const cores of CORES)
          for (const s of buildSystemTrace(sc, { cores, variant: v })) {
            const where = `${sc.id}:${v}:${cores}:${s.narration.key}`;
            s.state.regs.forEach((r, c) => {
              if (r.rip?.includes('<_start+0>'))
                expect(r.rflags, `${where}:cpu${c}`).toBe(IF_START);
            });
            for (const [p, pt] of Object.entries(s.state.ptRegs))
              if (pt?.rip.includes('<_start+0>')) expect(pt.rflags, `${where}:${p}`).toBe(IF_START);
          }
  });
  describe('Fix9 vm vs container text', () => {
    it('EPT and VMCS are expanded in the narration that first explains them', () => {
      const all = JSON.stringify(vmVsContainerStrings);
      expect(all).toContain('EPT (extended page tables');
      expect(all).toContain('EPT（extended page tables');
      expect(all).toContain('VMCS (virtual-machine control structure)');
      expect(all).toContain('VMCS（virtual-machine control structure）');
    });
  });
});

describe('Fix11 copy-on-write only on writable regions', () => {
  it('no read-only region is ever shown as copy-on-write, in any scenario', () => {
    const bad: string[] = [];
    let cow = 0;
    for (const { name, trace } of all())
      for (const s of trace)
        for (const [p, proc] of Object.entries(s.state.procs))
          for (const r of proc.vm ?? []) {
            if (r.resident === 'cow') cow++;
            if (r.resident === 'cow' && !r.perm.includes('w'))
              bad.push(`${name}:${s.narration.key}:${p}:${r.name}`);
          }
    expect(cow).toBeGreaterThan(0);
    expect([...new Set(bad)]).toEqual([]);
  });
});

describe('keyPress put_tty_queue path', () => {
  it('routes put_tty_queue from line discipline (pcache) to TTY buffer (ram.pc) in every variant and core count', () => {
    for (const variant of ['key', 'enter'] as const) {
      for (const cores of CORES) {
        const trace = buildSystemTrace(keyPress, { cores, variant });
        const queueStep = trace.find((s) => s.narration.key === `key.queue.${variant}`);
        expect(queueStep, `${variant}:${cores}`).toBeDefined();
        expect(queueStep?.state.message?.path, `${variant}:${cores}`).toEqual([
          'pcache',
          'cpu0',
          'bus',
          'ram.pc',
        ]);
      }
    }
  });
});
