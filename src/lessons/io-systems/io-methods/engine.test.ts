import type { Params } from '@/i18n/locales';
import { describe, expect, it } from 'vitest';
import { dmaCode, interruptCode, pollingCode } from './code';
import {
  DEFAULT_INPUT,
  LIMITS,
  METHODS,
  compareMethods,
  normalize,
  simulate,
  type IoMethod,
  type IoMethodsInput,
} from './engine';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const CODES = { polling: pollingCode, interrupt: interruptCode, dma: dmaCode } as const;

function formatTemplate(template: string, params: Params = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? `{${k}}`));
}

describe('io-methods presets and textbook numbers', () => {
  it('classic 4-byte transfer matches exact timing across all three methods', () => {
    const cmp = compareMethods(PRESETS.find((p) => p.id === 'classic')!.input);
    expect(cmp.timelines.polling.summary).toEqual({
      totalTime: 44,
      cpuIoTime: 44,
      cpuPollTime: 40,
      cpuOtherTime: 0,
      cpuUtilizationPct: 100,
      interrupts: 0,
    });
    expect(cmp.timelines.interrupt.summary).toEqual({
      totalTime: 60,
      cpuIoTime: 20,
      cpuPollTime: 0,
      cpuOtherTime: 40,
      cpuUtilizationPct: 33,
      interrupts: 4,
    });
    expect(cmp.timelines.dma.summary).toEqual({
      totalTime: 47,
      cpuIoTime: 7,
      cpuPollTime: 0,
      cpuOtherTime: 40,
      cpuUtilizationPct: 15,
      interrupts: 1,
    });
    expect(cmp.bestCpuMethod).toBe('dma');
    expect(cmp.fastestMethod).toBe('polling');
  });

  it('fast-device preset shows polling beating interrupts when deviceTime < isrCost', () => {
    const cmp = compareMethods(PRESETS.find((p) => p.id === 'fast-device')!.input);
    expect(cmp.timelines.polling.summary.cpuIoTime).toBe(12);
    expect(cmp.timelines.polling.summary.totalTime).toBe(12);
    expect(cmp.timelines.interrupt.summary.cpuIoTime).toBe(28);
    expect(cmp.timelines.interrupt.summary.totalTime).toBe(36);
    expect(cmp.timelines.dma.summary.cpuIoTime).toBe(10);
    expect(cmp.timelines.dma.summary.totalTime).toBe(18);
    expect(cmp.bestCpuMethod).toBe('dma');
    expect(cmp.fastestMethod).toBe('polling');
  });

  it('bulk-dma preset wins on both CPU time and wall-clock time', () => {
    const cmp = compareMethods(PRESETS.find((p) => p.id === 'bulk-dma')!.input);
    expect(cmp.timelines.polling.summary.totalTime).toBe(108);
    expect(cmp.timelines.interrupt.summary.totalTime).toBe(156);
    expect(cmp.timelines.interrupt.summary.cpuIoTime).toBe(60);
    expect(cmp.timelines.interrupt.summary.interrupts).toBe(12);
    expect(cmp.timelines.dma.summary.totalTime).toBe(103);
    expect(cmp.timelines.dma.summary.cpuIoTime).toBe(7);
    expect(cmp.timelines.dma.summary.interrupts).toBe(1);
    expect(cmp.bestCpuMethod).toBe('dma');
    expect(cmp.fastestMethod).toBe('dma');
  });

  it('single-byte preset shows DMA setup + IRQ overhead outweighing polling', () => {
    const cmp = compareMethods(PRESETS.find((p) => p.id === 'single-byte')!.input);
    expect(cmp.timelines.polling.summary.totalTime).toBe(3);
    expect(cmp.timelines.polling.summary.cpuIoTime).toBe(3);
    expect(cmp.timelines.interrupt.summary.totalTime).toBe(8);
    expect(cmp.timelines.interrupt.summary.cpuIoTime).toBe(6);
    expect(cmp.timelines.dma.summary.totalTime).toBe(11);
    expect(cmp.timelines.dma.summary.cpuIoTime).toBe(9);
    expect(cmp.bestCpuMethod).toBe('polling');
    expect(cmp.fastestMethod).toBe('polling');
  });
});

describe('io-methods mathematical and structural invariants', () => {
  it('interrupt saves CPU I/O time over polling if and only if deviceTime > isrCost, while DMA costs dmaSetup + isrCost with 1 IRQ', () => {
    for (const bytes of [1, 4, 12]) {
      for (const deviceTime of [1, 4, 5, 10]) {
        for (const isrCost of [1, 4, 5, 8]) {
          for (const copyCost of [1, 3]) {
            const dmaSetup = 3;
            const cmp = compareMethods({ bytes, deviceTime, copyCost, isrCost, dmaSetup });
            const pollCpu = cmp.timelines.polling.summary.cpuIoTime;
            const irqCpu = cmp.timelines.interrupt.summary.cpuIoTime;
            expect(irqCpu < pollCpu).toBe(deviceTime > isrCost);
            expect(cmp.timelines.dma.summary.interrupts).toBe(1);
            expect(cmp.timelines.dma.summary.cpuIoTime).toBe(dmaSetup + isrCost);
          }
        }
      }
    }
  });

  it('produces contiguous non-overlapping CPU timelines and valid device/IRQ alignments', () => {
    for (const preset of PRESETS) {
      const cmp = compareMethods(preset.input);
      for (const m of METHODS) {
        const tl = cmp.timelines[m];
        let cursor = 0;
        let ioSum = 0;
        let otherSum = 0;
        for (const seg of tl.cpu) {
          expect(seg.start).toBe(cursor);
          expect(seg.end).toBeGreaterThan(seg.start);
          cursor = seg.end;
          if (seg.kind === 'other') otherSum += seg.end - seg.start;
          else ioSum += seg.end - seg.start;
        }
        expect(cursor).toBe(tl.summary.totalTime);
        expect(ioSum).toBe(tl.summary.cpuIoTime);
        expect(otherSum).toBe(tl.summary.cpuOtherTime);
        expect(tl.summary.cpuIoTime + tl.summary.cpuOtherTime).toBe(tl.summary.totalTime);
        expect(tl.device).toHaveLength(cmp.input.bytes);
        for (const d of tl.device) {
          expect(d.end - d.start).toBe(cmp.input.deviceTime);
        }
        expect(tl.irqTimes).toHaveLength(tl.summary.interrupts);
      }
    }
  });

  it('traces reach final summary, preserve monotonic time, and share comparison structurally', () => {
    for (const preset of PRESETS) {
      for (const m of METHODS) {
        const trace = simulate(preset.input, m);
        expect(trace.length).toBeGreaterThan(1);
        const shared = trace[0]!.state.comparison;
        let prevTime = 0;
        for (const step of trace) {
          expect(step.state.comparison).toBe(shared);
          expect(step.state.time).toBeGreaterThanOrEqual(prevTime);
          prevTime = step.state.time;
        }
        const last = trace.at(-1)!.state;
        const sum = shared.timelines[m].summary;
        expect(last.phase).toBe('done');
        expect(last.time).toBe(sum.totalTime);
        expect(last.bytesIssued).toBe(preset.input.bytes);
        expect(last.bytesCompleted).toBe(preset.input.bytes);
        expect(last.cpuIoSoFar).toBe(sum.cpuIoTime);
        expect(last.cpuPollSoFar).toBe(sum.cpuPollTime);
        expect(last.cpuOtherSoFar).toBe(sum.cpuOtherTime);
        expect(last.interruptsSoFar).toBe(sum.interrupts);
      }
    }
  });

  it('every preset and method emits valid strings keys, placeholders, and code marks', () => {
    for (const preset of PRESETS) {
      for (const m of METHODS) {
        const trace = simulate(preset.input, m);
        const code = CODES[m];
        for (const step of trace) {
          const key = step.narration.key as StringKey;
          expect(strings.en).toHaveProperty(key);
          expect(strings['zh-TW']).toHaveProperty(key);
          const enText = formatTemplate(strings.en[key], step.narration.params);
          const zhText = formatTemplate(strings['zh-TW'][key], step.narration.params);
          expect(enText).not.toMatch(/\{\w+\}/);
          expect(zhText).not.toMatch(/\{\w+\}/);
          for (const mark of step.marks ?? []) {
            expect(code.marks[mark], `${preset.id}:${m}:${mark}`).toBeDefined();
          }
        }
      }
    }
  });

  it('exercises every defined code mark and keeps irqLine / dmaRemaining exact across traces', () => {
    for (const m of METHODS) {
      const seen = new Set<string>();
      for (const preset of PRESETS) {
        const trace = simulate(preset.input, m);
        for (const step of trace) {
          for (const mark of step.marks ?? []) seen.add(mark);
          const { phase, irqLine } = step.state;
          const expectIrq = phase === 'isr' || (phase === 'done' && m !== 'polling');
          expect(irqLine, `${preset.id}:${m}:${phase}`).toBe(expectIrq);
        }
        if (m === 'dma') {
          const remainingSeq = trace.map((s) => s.state.dmaRemaining);
          expect(remainingSeq[0]).toBe(preset.input.bytes);
          expect(remainingSeq.at(-1)).toBe(0);
          for (let i = 1; i < remainingSeq.length; i++) {
            expect(remainingSeq[i]).toBeLessThanOrEqual(remainingSeq[i - 1]!);
          }
          expect(new Set(remainingSeq).size).toBe(preset.input.bytes + 1);
        }
      }
      expect(seen).toEqual(new Set(Object.keys(CODES[m].marks)));
    }
  });

  it('never throws and clamps worst-case LIMITS and malformed inputs gracefully', () => {
    const maxInput: IoMethodsInput = {
      bytes: LIMITS.bytes.max,
      deviceTime: LIMITS.deviceTime.max,
      copyCost: LIMITS.copyCost.max,
      isrCost: LIMITS.isrCost.max,
      dmaSetup: LIMITS.dmaSetup.max,
    };
    const minInput: IoMethodsInput = {
      bytes: LIMITS.bytes.min,
      deviceTime: LIMITS.deviceTime.min,
      copyCost: LIMITS.copyCost.min,
      isrCost: LIMITS.isrCost.min,
      dmaSetup: LIMITS.dmaSetup.min,
    };

    for (const inp of [maxInput, minInput]) {
      for (const m of METHODS) {
        const trace = simulate(inp, m);
        const last = trace.at(-1)!.state;
        const sum = last.comparison.timelines[m].summary;
        expect(sum.totalTime).toBeGreaterThan(0);
        expect(sum.cpuIoTime).toBeGreaterThan(0);
        expect(sum.cpuOtherTime).toBeGreaterThanOrEqual(0);
        expect(sum.cpuUtilizationPct).toBeGreaterThanOrEqual(0);
        expect(sum.cpuUtilizationPct).toBeLessThanOrEqual(100);
      }
    }

    const garbage = normalize({
      bytes: NaN,
      deviceTime: Infinity,
      copyCost: -99,
      isrCost: 9999,
      dmaSetup: 0,
    });
    expect(garbage).toEqual({
      bytes: DEFAULT_INPUT.bytes,
      deviceTime: DEFAULT_INPUT.deviceTime,
      copyCost: LIMITS.copyCost.min,
      isrCost: LIMITS.isrCost.max,
      dmaSetup: LIMITS.dmaSetup.min,
    });
    expect(() => simulate(null, 'invalid' as IoMethod)).not.toThrow();
    expect(simulate(undefined, 'bogus' as IoMethod)[0]!.state.method).toBe('polling');
  });
});

describe('method labels (Fix4 L-io-systems-04)', () => {
  it('does not label only polling as PIO: interrupt-driven I/O is PIO too', () => {
    for (const loc of ['en', 'zh-TW'] as const)
      expect(strings[loc]['method.polling']).not.toMatch(/PIO/);
  });
});

describe('start narration counts bytes as n (phase 4 plural)', () => {
  it('passes n so a 1-byte transfer reads “1 byte”', () => {
    for (const m of METHODS) {
      const first = simulate({ ...DEFAULT_INPUT, bytes: 1 }, m)[0]!;
      expect(first.narration).toMatchObject({ key: 'step.start', params: { n: 1 } });
    }
    expect(strings.en['step.start.one']).toMatch(/1 byte using/);
  });
});
