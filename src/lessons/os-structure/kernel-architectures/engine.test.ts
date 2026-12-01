import { describe, expect, it } from 'vitest';
import { linesFor } from '@/engine/code';
import { unusedMarks } from '@/lessons/_testMarks';
import { code } from './code';
import { ARCHS, COST, KERNEL_COMPONENTS, path, simulate, totals } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('kernel architectures', () => {
  it('a monolithic read needs exactly two mode switches and no messages or address-space switches', () => {
    for (const cached of [true, false]) {
      const t = totals('mono', cached);
      expect(t.mode).toBe(2);
      expect(t.ctx).toBe(0);
      expect(t.msg).toBe(0);
    }
    expect(totals('mono', true).call).toBe(2);
    expect(totals('mono', false).call).toBe(3);
  });
  it('a microkernel read costs many more switches, messages and time than every other design', () => {
    for (const cached of [true, false]) {
      const micro = totals('micro', cached);
      for (const a of ARCHS.filter((x) => x !== 'micro')) {
        const o = totals(a, cached);
        expect(micro.mode, `${a} ${cached}`).toBeGreaterThan(o.mode);
        expect(micro.ns).toBeGreaterThan(o.ns * 2);
      }
    }
    expect(totals('micro', true)).toMatchObject({ mode: 4, ctx: 2, msg: 2 });
    expect(totals('micro', false)).toMatchObject({ mode: 10, ctx: 4, msg: 4 });
  });
  it('modular matches monolithic in switches; layered is slower than monolithic because of per-layer checks', () => {
    expect(totals('modular', false).mode).toBe(totals('mono', false).mode);
    expect(totals('layered', false).ns).toBeGreaterThan(totals('mono', false).ns);
    expect(totals('hybrid', false).irp).toBe(3);
  });
  it('a cache hit never makes the path longer; microkernel keeps the fewest components in kernel mode', () => {
    for (const a of ARCHS) {
      expect(path(a, true).length).toBeLessThanOrEqual(path(a, false).length);
      expect(totals(a, true).ns).toBeLessThanOrEqual(totals(a, false).ns);
    }
    expect(Math.min(...Object.values(KERNEL_COMPONENTS))).toBe(KERNEL_COMPONENTS.micro);
  });
  it('trace counters are the running sum of hops and end at the totals; time uses the unit costs', () => {
    for (const a of ARCHS)
      for (const cached of [true, false]) {
        const t = simulate(a, cached);
        const last = t.at(-1)!.state;
        const tot = totals(a, cached);
        expect({
          mode: last.mode,
          ctx: last.ctx,
          msg: last.msg,
          call: last.call,
          irp: last.irp,
          ns: last.ns,
        }).toEqual(tot);
        let prev = 0;
        for (const s of t) {
          expect(s.state.ns).toBeGreaterThanOrEqual(prev);
          prev = s.state.ns;
        }
      }
    expect(COST.mode).toBeGreaterThan(COST.call);
  });
  it('every step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const cached of [true, false])
        for (const step of simulate(p.id, cached)) {
          expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
          for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
        }
  });
  it('every hop highlights its own line(s): the highlight moves with the request (S-os-structure-05)', () => {
    for (const a of ARCHS)
      for (const cached of [true, false]) {
        const t = simulate(a, cached);
        for (let i = 1; i < t.length; i++) {
          const prev = linesFor(code, t[i - 1]!.marks);
          const cur = linesFor(code, t[i]!.marks);
          expect(cur.length, `${a} ${cached} ${t[i]!.narration.key}`).toBeGreaterThan(0);
          expect(cur, `${a} ${cached} ${t[i]!.narration.key}`).not.toEqual(prev);
        }
      }
    // the microkernel's hops visit the application, the FS server and the disk server
    const micro = simulate('micro', false).map((s) => s.marks?.[0]);
    expect(micro).toEqual([
      'init',
      'micro-send',
      'micro-fs',
      'micro-fsDisk',
      'micro-drv',
      'micro-hw',
      'micro-drvReply',
      'micro-fsBack',
      'micro-fsReply',
      'micro-app',
      'done',
    ]);
  });
  it('every code mark is used by some architecture', () => {
    const traces = ARCHS.flatMap((a) => [simulate(a, true), simulate(a, false)]);
    expect(unusedMarks(code, traces)).toEqual([]);
  });
});
