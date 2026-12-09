import type { Params } from '@/i18n/locales';
import { describe, expect, it } from 'vitest';
import { doubleCode, errorCacheCode, singleCode, spoolingCode, unbufferedCode } from './code';
import {
  BUF_MODES,
  DEFAULT_INPUT,
  LIMITS,
  MODES,
  compareAll,
  normalize,
  simulate,
  type KernelIoInput,
  type SubsysMode,
} from './engine';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const CODES = {
  unbuffered: unbufferedCode,
  single: singleCode,
  double: doubleCode,
  spooling: spoolingCode,
  errors: errorCacheCode,
} as const;

function formatTemplate(template: string, params: Params = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? `{${k}}`));
}

describe('kernel-io-subsystem presets and textbook numbers', () => {
  it('classic preset matches buffering (55 / 45 / 41 ms), spooling (15 -> 3 ms), and 1-retry recovery', () => {
    const cmp = compareAll(PRESETS.find((p) => p.id === 'classic')!.input);
    expect(cmp.buffering.timelines.unbuffered.summary.totalTime).toBe(55);
    expect(cmp.buffering.timelines.single.summary.totalTime).toBe(45);
    expect(cmp.buffering.timelines.double.summary.totalTime).toBe(41);
    expect(cmp.spooling.directAvgWait).toBe(15);
    expect(cmp.spooling.spoolAvgWait).toBe(3);
    expect(cmp.errorCache).toEqual({
      requests: 3,
      cacheHits: 1,
      deviceAttempts: 3,
      retriesUsed: 1,
      eioErrors: 0,
      finalOutcome: 'ok',
    });
  });

  it('double-wins preset shows single buffering stalling behind copy (48 > 45 ms) while double drops to 36 ms', () => {
    const cmp = compareAll(PRESETS.find((p) => p.id === 'double-wins')!.input);
    expect(cmp.buffering.timelines.unbuffered.summary.totalTime).toBe(45);
    expect(cmp.buffering.timelines.single.summary.totalTime).toBe(48);
    expect(cmp.buffering.timelines.double.summary.totalTime).toBe(36);
    expect(cmp.spooling.directAvgWait).toBe(19);
    expect(cmp.spooling.spoolAvgWait).toBe(1);
    expect(cmp.errorCache).toEqual({
      requests: 3,
      cacheHits: 1,
      deviceAttempts: 4,
      retriesUsed: 2,
      eioErrors: 0,
      finalOutcome: 'ok',
    });
  });

  it('permanent-eio and cpu-bound presets match exact buffering and EIO exhaustion behavior', () => {
    const perm = compareAll(PRESETS.find((p) => p.id === 'permanent-eio')!.input);
    expect(perm.buffering.timelines.unbuffered.summary.totalTime).toBe(40);
    expect(perm.buffering.timelines.single.summary.totalTime).toBe(38);
    expect(perm.buffering.timelines.double.summary.totalTime).toBe(35);
    expect(perm.errorCache).toEqual({
      requests: 3,
      cacheHits: 1,
      deviceAttempts: 4,
      retriesUsed: 2,
      eioErrors: 1,
      finalOutcome: 'eio',
    });

    const cpu = compareAll(PRESETS.find((p) => p.id === 'cpu-bound')!.input);
    expect(cpu.buffering.timelines.unbuffered.summary.totalTime).toBe(48);
    expect(cpu.buffering.timelines.single.summary.totalTime).toBe(43);
    expect(cpu.buffering.timelines.double.summary.totalTime).toBe(43);
    expect(cpu.errorCache.finalOutcome).toBe('eio');
    expect(cpu.errorCache.retriesUsed).toBe(0);
  });
});

describe('kernel-io-subsystem mathematical and structural invariants', () => {
  it('double buffering never takes longer than single buffering, segments never overlap on shared resources, and spool/retry formulas hold', () => {
    for (const blocks of [2, 5]) {
      for (const deviceTime of [2, 6]) {
        for (const copyTime of [1, 3]) {
          for (const processTime of [1, 6]) {
            const cmp = compareAll({
              blocks,
              deviceTime,
              copyTime,
              processTime,
              spoolTime: 2,
              printTime: 6,
              maxRetries: 2,
              faultCount: 3,
            });
            const s = cmp.buffering.timelines.single;
            const d = cmp.buffering.timelines.double;
            expect(d.summary.totalTime).toBeLessThanOrEqual(s.summary.totalTime);

            for (const m of BUF_MODES) {
              const tl = cmp.buffering.timelines[m];
              for (let i = 1; i < tl.dev.length; i++) {
                expect(tl.dev[i]!.start).toBeGreaterThanOrEqual(tl.dev[i - 1]!.end);
              }
              const cpuSegs = [...tl.copy, ...tl.proc].sort((a, b) => a.start - b.start);
              for (let i = 1; i < cpuSegs.length; i++) {
                expect(cpuSegs[i]!.start).toBeGreaterThanOrEqual(cpuSegs[i - 1]!.end);
              }
            }

            expect(cmp.spooling.spoolAvgWait).toBeLessThanOrEqual(cmp.spooling.directAvgWait);
            expect(cmp.errorCache.eioErrors).toBe(1);
          }
        }
      }
    }

    for (let maxRetries = 0; maxRetries <= 3; maxRetries++) {
      for (let faultCount = 0; faultCount <= 3; faultCount++) {
        const cmp = compareAll({ maxRetries, faultCount });
        expect(cmp.errorCache.eioErrors).toBe(faultCount > maxRetries ? 1 : 0);
      }
    }
  });

  it('traces preserve monotonic time, structural sharing, and match final summary counters across all 5 modes', () => {
    for (const preset of PRESETS) {
      for (const mode of MODES) {
        const trace = simulate(preset.input, mode);
        expect(trace.length).toBeGreaterThan(1);
        const shared = trace[0]!.state.comparison;
        let prev = 0;
        for (const step of trace) {
          expect(step.state.comparison).toBe(shared);
          expect(step.state.time).toBeGreaterThanOrEqual(prev);
          prev = step.state.time;
        }
        const last = trace.at(-1)!.state;
        expect(last.phase).toBe('done');
        if (mode === 'spooling') {
          expect(last.jobsPrinted).toBe(3);
          expect(last.spoolQueue).toEqual([]);
          expect(last.printingJob).toBeNull();
          expect(last.time).toBe(shared.spooling.spoolPrinterDone);
        } else if (mode === 'errors') {
          expect(last.lastStatus).toBe(shared.errorCache.finalOutcome);
          expect(last.cacheEntries).toEqual(
            shared.errorCache.finalOutcome === 'ok' ? [10, 24] : [10],
          );
        } else {
          expect(last.blocksDone).toBe(preset.input.blocks);
          expect(last.time).toBe(shared.buffering.timelines[mode].summary.totalTime);
        }
      }
    }
  });

  it('every preset and mode emits valid strings, resolves all placeholders, and exercises 100% of code marks', () => {
    for (const mode of MODES) {
      const seen = new Set<string>();
      const code = CODES[mode];
      for (const preset of PRESETS) {
        const trace = simulate(preset.input, mode);
        for (const step of trace) {
          const key = step.narration.key as StringKey;
          expect(strings.en).toHaveProperty(key);
          expect(strings['zh-TW']).toHaveProperty(key);
          expect(formatTemplate(strings.en[key], step.narration.params)).not.toMatch(/\{\w+\}/);
          expect(formatTemplate(strings['zh-TW'][key], step.narration.params)).not.toMatch(
            /\{\w+\}/,
          );
          for (const mark of step.marks ?? []) {
            expect(code.marks[mark], `${preset.id}:${mode}:${mark}`).toBeDefined();
            seen.add(mark);
          }
        }
      }
      expect(seen, `dead marks in ${mode}`).toEqual(new Set(Object.keys(code.marks)));
    }
  });

  it('single buffering marks prime read separately from overlapped reads and clean reads emit ok status', () => {
    const singleTrace = simulate(PRESETS[0]!.input, 'single');
    const readSteps = singleTrace.filter((s) => s.narration.key === 'step.buf.read');
    expect(readSteps.length).toBeGreaterThan(1);
    expect(readSteps[0]!.marks).toEqual(['sbuf-read']);
    for (const step of readSteps.slice(1)) {
      expect(step.marks).toEqual(['sbuf-next']);
    }

    for (const preset of PRESETS) {
      const errTrace = simulate(preset.input, 'errors');
      for (const step of errTrace) {
        if (step.narration.key === 'step.ec.readOk') {
          expect(step.state.lastStatus).toBe('ok');
        }
      }
    }
  });

  it('never throws and clamps worst-case LIMITS and malformed inputs gracefully', () => {
    const maxInput: KernelIoInput = {
      blocks: LIMITS.blocks.max,
      deviceTime: LIMITS.deviceTime.max,
      copyTime: LIMITS.copyTime.max,
      processTime: LIMITS.processTime.max,
      spoolTime: LIMITS.spoolTime.max,
      printTime: LIMITS.printTime.max,
      maxRetries: LIMITS.maxRetries.max,
      faultCount: LIMITS.faultCount.max,
    };
    const minInput: KernelIoInput = {
      blocks: LIMITS.blocks.min,
      deviceTime: LIMITS.deviceTime.min,
      copyTime: LIMITS.copyTime.min,
      processTime: LIMITS.processTime.min,
      spoolTime: LIMITS.spoolTime.min,
      printTime: LIMITS.printTime.min,
      maxRetries: LIMITS.maxRetries.min,
      faultCount: LIMITS.faultCount.min,
    };

    for (const inp of [maxInput, minInput]) {
      for (const mode of MODES) {
        const trace = simulate(inp, mode);
        expect(trace.at(-1)!.state.time).toBeGreaterThan(0);
      }
    }

    const garbage = normalize({
      blocks: NaN,
      deviceTime: -9,
      copyTime: 99,
      processTime: Infinity,
      spoolTime: 0,
      printTime: 999,
      maxRetries: -1,
      faultCount: 99,
    });
    expect(garbage).toEqual({
      blocks: DEFAULT_INPUT.blocks,
      deviceTime: LIMITS.deviceTime.min,
      copyTime: LIMITS.copyTime.max,
      processTime: DEFAULT_INPUT.processTime,
      spoolTime: LIMITS.spoolTime.min,
      printTime: LIMITS.printTime.max,
      maxRetries: LIMITS.maxRetries.min,
      faultCount: LIMITS.faultCount.max,
    });
    expect(() => simulate(null, 'bad' as SubsysMode)).not.toThrow();
    expect(simulate(undefined, 'bad' as SubsysMode)[0]!.state.mode).toBe('double');
  });
  it('double buffering highlights the priming read for B0 and the next-block read after it', () => {
    for (const preset of PRESETS) {
      const reads = simulate(preset.input, 'double').filter(
        (st) => st.narration.key === 'step.buf.read',
      );
      expect(reads.length).toBeGreaterThan(1);
      expect(reads[0]!.marks).toEqual(['dbuf-prime', 'dbuf-wait', 'dbuf-swap']);
      for (const st of reads.slice(1)) expect(st.marks).not.toContain('dbuf-prime');
    }
  });
});

describe('Fix4 kernel-io-subsystem findings', () => {
  it('a failed attempt with no retry left shows FAIL, not RETRY (M-io-systems-21)', () => {
    for (let maxRetries = 0; maxRetries <= 3; maxRetries++)
      for (let faultCount = 0; faultCount <= 3; faultCount++) {
        const trace = simulate({ ...DEFAULT_INPUT, maxRetries, faultCount }, 'errors');
        for (const s of trace) {
          if (s.state.phase !== 'read' || s.state.currentReq !== 2) continue; // req #3 is the faulty one
          const a = s.state.attemptNum;
          const failed = a <= faultCount;
          expect(s.state.lastStatus, `${maxRetries}/${faultCount} #${a}`).toBe(
            !failed ? 'ok' : a <= maxRetries ? 'retry' : 'fail',
          );
          if (failed && a > maxRetries) expect(s.narration.key).toBe('step.ec.readFailLast');
        }
      }
  });

  it('every double-buffer block highlights the swap after its wait (L-io-systems-38)', () => {
    for (const s of simulate(DEFAULT_INPUT, 'double'))
      if (s.narration.key === 'step.buf.read') expect(s.marks).toContain('dbuf-swap');
  });

  it('spooling and EIO steps highlight the lines the narration describes (L-io-systems-34)', () => {
    const line = (m: string, c: typeof spoolingCode) => c.code.split('\n')[c.marks[m]![0]! - 1]!;
    expect(line('sp-write', spoolingCode)).toMatch(/write_spool_file/);
    expect(line('sp-send', spoolingCode)).toMatch(/send_to_printer/);
    expect(line('ec-log', errorCacheCode)).toMatch(/log_sense_error/);
    const sp = simulate(DEFAULT_INPUT, 'spooling');
    for (const s of sp) {
      if (s.narration.key === 'step.sp.enqueue') expect(s.marks).toContain('sp-write');
      if (s.narration.key === 'step.sp.dequeue') expect(s.marks).toContain('sp-send');
    }
    const eio = simulate(PRESETS.find((p) => p.id === 'permanent-eio')!.input, 'errors');
    expect(eio.find((s) => s.narration.key === 'step.ec.eio')!.marks).toContain('ec-log');
  });
});

describe('EIO narration counts attempts as n (phase 4 plural)', () => {
  it('maxRetries 0 gives n = 1 (the singular sentence), the default n = 3', () => {
    const p = PRESETS.find((x) => x.id === 'permanent-eio')!.input;
    const eio = (maxRetries: number) =>
      simulate({ ...p, maxRetries }, 'errors').find((s) => s.narration.key === 'step.ec.eio');
    expect(eio(0)?.narration.params).toMatchObject({ n: 1 });
    expect(eio(2)?.narration.params).toMatchObject({ n: 3 });
  });
});

describe('errors-mode metrics count up step by step (S-io-systems-10)', () => {
  it('start at zero, never decrease, and end at the whole-run totals', () => {
    for (let maxRetries = 0; maxRetries <= 3; maxRetries++)
      for (let faultCount = 0; faultCount <= 3; faultCount++) {
        const trace = simulate({ ...DEFAULT_INPUT, maxRetries, faultCount }, 'errors');
        const first = trace[0]!.state.ecSoFar;
        expect(first).toEqual({ requests: 0, hits: 0, attempts: 0, retries: 0, outcome: 'none' });
        for (let i = 1; i < trace.length; i++) {
          const a = trace[i - 1]!.state.ecSoFar;
          const b = trace[i]!.state.ecSoFar;
          expect(b.attempts).toBeGreaterThanOrEqual(a.attempts);
          expect(b.retries).toBeGreaterThanOrEqual(a.retries);
          expect(b.hits).toBeGreaterThanOrEqual(a.hits);
        }
        const last = trace.at(-1)!.state;
        const fin = last.comparison.errorCache;
        expect(last.ecSoFar).toEqual({
          requests: fin.requests,
          hits: fin.cacheHits,
          attempts: fin.deviceAttempts,
          retries: fin.retriesUsed,
          outcome: fin.finalOutcome,
        });
        // the result is unknown until the last step
        for (const s of trace.slice(0, -1)) expect(s.state.ecSoFar.outcome).toBe('none');
      }
  });

  it('a retry counts from its retry step', () => {
    const trace = simulate({ ...DEFAULT_INPUT, maxRetries: 2, faultCount: 1 }, 'errors');
    const retry = trace.find((s) => s.state.phase === 'retry')!;
    expect(retry.state.ecSoFar).toMatchObject({ attempts: 2, retries: 1 });
  });
});

// Fix16 M-U19-01: the slots follow the events narrated so far, not the clock. At an instant shared
// by several events, the proc step showed COPY B1 before "device finishes B1", then READY again.
describe('buffer slots never run ahead of the narration', () => {
  it('no READY/COPY before the read step, no FILLING before the previous read, no COPY → READY', () => {
    const bad: string[] = [];
    for (const blocks of [2, 3, 5])
      for (let deviceTime = 1; deviceTime <= 8; deviceTime++)
        for (let copyTime = 1; copyTime <= 4; copyTime++)
          for (let processTime = 1; processTime <= 8; processTime++)
            for (const mode of ['single', 'double'] as const) {
              const input = { ...DEFAULT_INPUT, blocks, deviceTime, copyTime, processTime };
              const read = new Set<number>();
              const prev: Record<string, string> = {};
              for (const s of simulate(input, mode)) {
                if (s.narration.key === 'step.buf.read') read.add(Number(s.narration.params?.b));
                for (const [name, slot] of [
                  ['A', s.state.bufA],
                  ['B', s.state.bufB],
                ] as const) {
                  const b = slot.block;
                  const id = `${mode} ${blocks}/${deviceTime}/${copyTime}/${processTime} ${name}`;
                  if (b === null) continue;
                  if ((slot.kind === 'ready' || slot.kind === 'copying') && !read.has(b))
                    bad.push(`${id}: ${slot.kind} B${b} before its read`);
                  if (slot.kind === 'filling' && b > 0 && !read.has(b - 1))
                    bad.push(`${id}: filling B${b} before B${b - 1} is read`);
                  if (slot.kind === 'ready' && prev[name] === `copying ${b}`)
                    bad.push(`${id}: B${b} copying → ready`);
                  prev[name] = `${slot.kind} ${b}`;
                }
              }
            }
    expect(bad.slice(0, 5)).toEqual([]);
  });

  it('double-wins: the proc step before B1 is read shows B1 still filling', () => {
    const preset = PRESETS.find((p) => p.id === 'double-wins')!;
    const trace = simulate(preset.input, 'double');
    const i = trace.findIndex(
      (s) => s.narration.key === 'step.buf.read' && s.narration.params?.b === 1,
    );
    expect(trace[i - 1]!.state.bufB).toEqual({ kind: 'filling', block: 1 });
    expect(trace[i]!.state.bufB).toEqual({ kind: 'ready', block: 1 });
  });
});
