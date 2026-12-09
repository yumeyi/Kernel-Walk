import contentZh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import { linesFor } from '@/engine/code';
import { code } from './code';
import { DEVICES, SCENARIOS, VECTORS, simulate } from './engine';
import quiz from './quiz';
import { strings } from './strings';

describe('interrupt walkthrough', () => {
  for (const sc of SCENARIOS) {
    describe(sc, () => {
      const trace = simulate(sc);

      it('starts in user mode with an empty kernel stack', () => {
        expect(trace[0]!.state).toMatchObject({ mode: 'user', stack: [], ipl: 0 });
      });

      it('is in kernel mode whenever contexts are saved on the kernel stack', () => {
        for (const s of trace) if (s.state.stack.length > 0) expect(s.state.mode).toBe('kernel');
      });

      it('never runs a device handler while its IRQ is masked by a higher-or-equal IPL', () => {
        for (const s of trace) {
          for (const d of DEVICES) {
            if (s.state.irq[d.id] === 'pending')
              expect(d.priority).toBeLessThanOrEqual(s.state.ipl);
          }
        }
      });

      it('ends back in user mode with nothing pending', () => {
        const last = trace[trace.length - 1]!.state;
        expect(last.mode).toBe('user');
        expect(last.stack).toEqual([]);
        expect(last.ipl).toBe(0);
        expect(Object.values(last.irq).every((v) => v === 'idle')).toBe(true);
      });

      it('highlights valid code lines and valid narration keys on every step', () => {
        for (const s of trace) {
          expect(s.marks?.length).toBeGreaterThan(0);
          for (const m of s.marks ?? []) {
            expect(linesFor(code, [m]).length, `unknown mark "${m}"`).toBeGreaterThan(0);
          }
          expect(
            strings.en[s.narration.key],
            `missing narration "${s.narration.key}"`,
          ).toBeTruthy();
        }
      });
    });
  }

  it('nested: the timer interrupts the disk handler (depth 2) and the keyboard waits', () => {
    const t = simulate('nested');
    expect(Math.max(...t.map((s) => s.state.stack.length))).toBe(2);
    const deep = t.find((s) => s.state.stack.length === 2)!.state;
    expect(deep.context).toBe('timer');
    expect(deep.stack.map((f) => f.context)).toEqual(['user', 'disk']);
    const firstPending = t.findIndex((s) => s.state.irq.keyboard === 'pending');
    const kbdRuns = t.findIndex((s) => s.state.context === 'keyboard');
    const diskDone = t.findIndex(
      (s, i) => i > firstPending && s.state.context === 'user' && s.state.ipl === 0,
    );
    expect(firstPending).toBeGreaterThan(0);
    expect(diskDone).toBeGreaterThan(firstPending);
    expect(kbdRuns).toBeGreaterThan(diskDone);
  });

  it('syscall: number 3 (read) goes in, the byte count comes back in eax', () => {
    const t = simulate('syscall');
    expect(t.some((s) => s.state.eax === '3' && s.state.mode === 'user')).toBe(true);
    expect(t[t.length - 1]!.state.eax).toBe('4');
    expect(t.some((s) => s.state.vector === 128)).toBe(true);
  });

  it('exception: the faulting process is terminated and another process runs', () => {
    const last = simulate('exception').at(-1)!.state;
    expect(last.terminated).toBe(true);
    expect(last.context).toBe('other-process');
  });

  it('device: returns to the instruction after the interrupted one', () => {
    const t = simulate('device');
    expect(t[0]!.state.pc).toBe('main+0x24');
    expect(t.at(-1)!.state.pc).toBe('main+0x26');
  });
  it('every step that raises the IPL highlights set_ipl (mask)', () => {
    for (const sc of ['device', 'syscall', 'exception', 'nested'] as const) {
      const t = simulate(sc);
      t.forEach((st, i) => {
        if (i > 0 && st.state.ipl > t[i - 1]!.state.ipl)
          expect(st.marks, `${sc}#${i} ${st.narration.key}`).toContain('mask');
      });
    }
  });
});

describe('highlighted lines follow what common_entry executes', () => {
  const HANDLERS = new Set(VECTORS.map((v) => v.handler));
  for (const sc of SCENARIOS) {
    const t = simulate(sc);
    it(`${sc}: entering a handler highlights the saves, set_ipl and the dispatch`, () => {
      t.forEach((st, i) => {
        const prevPc = i > 0 ? t[i - 1]!.state.pc : '';
        if (HANDLERS.has(st.state.pc) && !HANDLERS.has(prevPc))
          for (const m of ['save-regs', 'mask', 'dispatch'])
            expect(st.marks, `${sc}#${i} ${st.narration.key}`).toContain(m);
      });
    });
    it(`${sc}: returning through iret highlights set_ipl(old) and the restore`, () => {
      t.forEach((st, i) => {
        if (!st.marks?.includes('iret') || st.state.context === 'other-process') return;
        const marks = [...(t[i - 1]?.marks ?? []), ...(st.marks ?? [])];
        for (const m of ['unmask', 'restore'])
          expect(marks, `${sc}#${i} ${st.narration.key}`).toContain(m);
      });
    });
    it(`${sc}: the PC becomes common_entry at the vector lookup, not while saving`, () => {
      for (const st of t) {
        if (st.state.phase === 'save') {
          expect(st.state.pc).not.toBe('common_entry');
          expect(st.state.context).toBe('hw');
          expect(st.state.vector).toBeNull();
        }
      }
    });
    it(`${sc}: the served vector stays highlighted while its handler runs`, () => {
      for (const st of t) {
        const v = VECTORS.find((x) => st.state.pc.split('+')[0] === x.handler);
        if (v) expect(st.state.vector, `${sc} ${st.narration.key}`).toBe(v.vector);
      }
    });
    it(`${sc}: restore steps still run in the kernel; the return is its own step`, () => {
      for (const st of t)
        if (st.state.phase === 'restore')
          expect(st.state, `${sc} ${st.narration.key}`).toMatchObject({ mode: 'kernel' });
    });
  }

  it('exception: killing the process highlights do_exit, not force_signal', () => {
    const t = simulate('exception');
    const kill = t.find((s) => s.narration.key === 'exception.kill')!;
    expect(kill.marks).toContain('exit');
    expect(kill.marks).not.toContain('fault');
  });

  it('nested: the unmasked keyboard is taken only after iret (IF = 0 until then)', () => {
    const t = simulate('nested');
    const unmask = t.findIndex((s) => s.narration.key === 'nested.unmask');
    expect(t[unmask]!.state).toMatchObject({ ipl: 0, mode: 'kernel', pc: 'common_entry' });
    expect(t[unmask + 1]!.state).toMatchObject({ mode: 'user', stack: [] });
    expect(t[unmask + 1]!.marks).toEqual(['iret']);
    expect(t[unmask + 2]!.state.context).toBe('keyboard');
    expect(t[unmask + 2]!.state.stack[0]).toMatchObject({ context: 'user', pc: 'main+0x26' });
  });
});

describe('interrupts lesson text', () => {
  it('zh-TW calls a masked request 待處理 (pending), not 等待', () => {
    expect(contentZh).toContain('保持*待處理*（pending）');
  });

  it('zh-TW uses 待處理 for the pending state everywhere: stage, narration, quiz and text', () => {
    // 18e9258 renamed it in the MDX only; 等待 also reads as the process "waiting" state.
    const pendingAsWaiting = /保持等待|等待中|仍在等待|一直等待/;
    for (const [key, text] of Object.entries(strings['zh-TW']))
      expect(text, key).not.toMatch(pendingAsWaiting);
    expect(strings['zh-TW']['irq.pending']).toContain('待處理');
    expect(JSON.stringify(quiz)).not.toMatch(pendingAsWaiting);
    expect(contentZh).not.toMatch(pendingAsWaiting);
  });
});

describe('interrupts Fix16', () => {
  it('L-U01-03: when the process is killed the PC is still in common_entry, not schedule', () => {
    const t = simulate('exception');
    const kill = t.find((s) => s.narration.key === 'exception.kill')!;
    expect(kill.state.pc).toBe('common_entry');
    expect(t.some((s) => s.state.pc === 'schedule')).toBe(false);
  });

  it('L-U01-04: the return step lights only the write-back to eax, not the read of the number', () => {
    const t = simulate('syscall');
    const marks = (k: string) => t.find((s) => s.narration.key === k)!.marks;
    expect(marks('syscall.dispatch')).toEqual(
      expect.arrayContaining(['syscall-nr', 'syscall-call']),
    );
    expect(marks('syscall.dispatch')).not.toContain('syscall-ret');
    expect(marks('syscall.return')).toEqual(['syscall-ret']);
    for (const m of ['syscall-nr', 'syscall-call', 'syscall-ret'])
      expect(linesFor(code, [m]), m).toHaveLength(1);
  });

  it('L-U01-V-01: every handler acknowledges its interrupt in its own step', () => {
    const EOI = { 'eoi-kbd': 'keyboard', 'eoi-disk': 'disk', 'eoi-timer': 'timer' } as const;
    for (const sc of SCENARIOS)
      for (const st of simulate(sc))
        for (const m of st.marks ?? [])
          if (m in EOI) {
            const dev = EOI[m as keyof typeof EOI];
            expect(st.state.context, `${sc} ${st.narration.key}`).toBe(dev);
            expect(st.state.irq[dev], `${sc} ${st.narration.key}`).toBe('idle');
          }
    const t = simulate('nested');
    expect(t.find((s) => s.narration.key === 'nested.backToDisk')!.marks).toEqual([
      'unmask',
      'restore',
      'iret',
    ]);
  });
});
