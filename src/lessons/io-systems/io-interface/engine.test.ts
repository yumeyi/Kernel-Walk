import type { Params } from '@/i18n/locales';
import { describe, expect, it } from 'vitest';
import { asyncCode, blockingCode, nonblockingCode, vectoredCode } from './code';
import {
  DEFAULT_INPUT,
  IO_MODELS,
  LIMITS,
  MODES,
  compareMethods,
  normalize,
  simulate,
  type IoInterfaceInput,
  type IoMode,
} from './engine';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const CODES = {
  blocking: blockingCode,
  nonblocking: nonblockingCode,
  async: asyncCode,
  vectored: vectoredCode,
} as const;

function formatTemplate(template: string, params: Params = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? `{${k}}`));
}

describe('io-interface presets and textbook numbers', () => {
  it('classic preset matches blocking (27 ms), non-blocking (18 ms, 3 EAGAINs), async (15 ms), and vectored (9 vs 12 ms)', () => {
    const cmp = compareMethods(PRESETS.find((p) => p.id === 'classic')!.input);
    expect(cmp.models.blocking.summary).toEqual({
      model: 'blocking',
      totalTime: 27,
      ioCompleteTime: 15,
      ioBlockTime: 14,
      syscalls: 1,
      eagainCount: 0,
      overlappedWork: 0,
    });
    expect(cmp.models.nonblocking.summary).toEqual({
      model: 'nonblocking',
      totalTime: 18,
      ioCompleteTime: 18,
      ioBlockTime: 2,
      syscalls: 4,
      eagainCount: 3,
      overlappedWork: 12,
    });
    expect(cmp.models.async.summary).toEqual({
      model: 'async',
      totalTime: 15,
      ioCompleteTime: 15,
      ioBlockTime: 2,
      syscalls: 1,
      eagainCount: 0,
      overlappedWork: 12,
    });
    expect(cmp.fastestModels).toEqual(['async']);
    expect(cmp.vectored.summary).toEqual({
      separateTime: 12,
      vectoredTime: 9,
      separateSyscalls: 4,
      vectoredSyscalls: 1,
      syscallsSaved: 3,
      timeSaved: 3,
    });
  });

  it('spin-trap preset shows non-blocking polling wasting 6 EAGAINs and finishing slower than blocking', () => {
    const cmp = compareMethods(PRESETS.find((p) => p.id === 'spin-trap')!.input);
    expect(cmp.models.blocking.summary.totalTime).toBe(13);
    expect(cmp.models.nonblocking.summary.eagainCount).toBe(6);
    expect(cmp.models.nonblocking.summary.syscalls).toBe(7);
    expect(cmp.models.nonblocking.summary.totalTime).toBe(15);
    expect(cmp.models.nonblocking.summary.totalTime).toBeGreaterThan(
      cmp.models.blocking.summary.totalTime,
    );
  });

  it('data-ready preset has 0 EAGAINs in non-blocking mode and overlaps copy in async mode', () => {
    const cmp = compareMethods(PRESETS.find((p) => p.id === 'data-ready')!.input);
    expect(cmp.models.nonblocking.summary.eagainCount).toBe(0);
    expect(cmp.models.nonblocking.summary.syscalls).toBe(1);
    expect(cmp.models.nonblocking.summary.totalTime).toBe(13);
    expect(cmp.models.async.summary.overlappedWork).toBe(2);
    expect(cmp.models.async.summary.totalTime).toBe(11);
    expect(cmp.models.async.summary.ioBlockTime).toBe(0);
  });

  it('many-iovecs preset cuts 6 write() calls (24 ms) down to 1 writev() call (9 ms)', () => {
    const cmp = compareMethods(PRESETS.find((p) => p.id === 'many-iovecs')!.input);
    expect(cmp.vectored.summary).toEqual({
      separateTime: 24,
      vectoredTime: 9,
      separateSyscalls: 6,
      vectoredSyscalls: 1,
      syscallsSaved: 5,
      timeSaved: 15,
    });
  });
});

describe('io-interface mathematical and structural invariants', () => {
  it('maintains contiguous App timelines, non-blocking copy block, async block in aio_suspend(), and vectored syscall savings across parameter grids', () => {
    for (const deviceWait of [0, 8, 15]) {
      for (const copyTime of [1, 3]) {
        for (const syscallCost of [1, 3]) {
          for (const pollInterval of [1, 5]) {
            for (const appWork of [0, 6, 20]) {
              const buffers = 5;
              const cmp = compareMethods({
                deviceWait,
                copyTime,
                syscallCost,
                pollInterval,
                appWork,
                buffers,
              });

              for (const m of IO_MODELS) {
                const tl = cmp.models[m];
                let cursor = 0;
                for (const seg of tl.app) {
                  expect(seg.start).toBe(cursor);
                  expect(seg.end).toBeGreaterThan(seg.start);
                  cursor = seg.end;
                }
                expect(cursor).toBe(tl.summary.totalTime);
                expect(tl.summary.overlappedWork).toBeLessThanOrEqual(appWork);
                expect(tl.eagainTimes).toHaveLength(tl.summary.eagainCount);
              }

              expect(cmp.models.blocking.summary.syscalls).toBe(1);
              expect(cmp.models.nonblocking.summary.syscalls).toBe(
                cmp.models.nonblocking.summary.eagainCount + 1,
              );
              expect(cmp.models.nonblocking.summary.ioBlockTime).toBe(copyTime);
              expect(cmp.models.async.summary.ioBlockTime).toBe(
                Math.max(0, cmp.models.async.summary.ioCompleteTime - (syscallCost + appWork)),
              );
              expect(cmp.models.async.summary.syscalls).toBe(1);

              expect(cmp.vectored.summary.vectoredSyscalls).toBe(1);
              expect(cmp.vectored.summary.separateSyscalls).toBe(buffers);
              expect(cmp.vectored.summary.timeSaved).toBe((buffers - 1) * syscallCost);
            }
          }
        }
      }
    }
  });

  it('traces preserve monotonic time, structural sharing, and match final summary counters', () => {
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
          if (mode === 'nonblocking') {
            const tl = shared.models.nonblocking;
            expect(step.state.eagainSoFar).toBe(
              tl.eagainTimes.filter((et) => et <= step.state.time).length,
            );
          }
        }
        const last = trace.at(-1)!.state;
        expect(last.phase).toBe('done');
        expect(last.threadState).toBe('done');
        expect(last.lastReturn).toBe('bytes');

        if (mode === 'vectored') {
          expect(last.time).toBe(shared.vectored.summary.vectoredTime);
          expect(last.buffersGathered).toBe(preset.input.buffers);
          expect(last.syscallsSoFar).toBe(1);
        } else {
          const sum = shared.models[mode].summary;
          expect(last.time).toBe(sum.totalTime);
          expect(last.syscallsSoFar).toBe(sum.syscalls);
          expect(last.eagainSoFar).toBe(sum.eagainCount);
          expect(last.appWorkDone).toBe(preset.input.appWork);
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

  it('never throws and clamps worst-case LIMITS and malformed inputs gracefully', () => {
    const maxInput: IoInterfaceInput = {
      deviceWait: LIMITS.deviceWait.max,
      copyTime: LIMITS.copyTime.max,
      syscallCost: LIMITS.syscallCost.max,
      pollInterval: LIMITS.pollInterval.max,
      appWork: LIMITS.appWork.max,
      buffers: LIMITS.buffers.max,
    };
    const minInput: IoInterfaceInput = {
      deviceWait: LIMITS.deviceWait.min,
      copyTime: LIMITS.copyTime.min,
      syscallCost: LIMITS.syscallCost.min,
      pollInterval: LIMITS.pollInterval.min,
      appWork: LIMITS.appWork.min,
      buffers: LIMITS.buffers.min,
    };

    for (const inp of [maxInput, minInput]) {
      for (const mode of MODES) {
        const trace = simulate(inp, mode);
        const last = trace.at(-1)!.state;
        expect(last.time).toBeGreaterThan(0);
      }
    }

    const garbage = normalize({
      deviceWait: NaN,
      copyTime: -5,
      syscallCost: Infinity,
      pollInterval: 999,
      appWork: -1,
      buffers: 0,
    });
    expect(garbage).toEqual({
      deviceWait: DEFAULT_INPUT.deviceWait,
      copyTime: LIMITS.copyTime.min,
      syscallCost: DEFAULT_INPUT.syscallCost,
      pollInterval: LIMITS.pollInterval.max,
      appWork: LIMITS.appWork.min,
      buffers: LIMITS.buffers.min,
    });
    expect(() => simulate(null, 'invalid' as IoMode)).not.toThrow();
    expect(simulate(undefined, 'bogus' as IoMode)[0]!.state.mode).toBe('blocking');
  });
  it('a single EAGAIN is reported in the singular', () => {
    const end = simulate(
      { deviceWait: 1, copyTime: 2, syscallCost: 1, pollInterval: 4, appWork: 10 },
      'nonblocking',
    ).at(-1)!;
    expect(end.narration.params?.eagain).toBe(1);
    expect(end.narration.key).toBe('step.nb.finishOne');
  });
});

describe('Fix4 io-interface findings', () => {
  const spin = PRESETS.find((p) => p.id === 'spin-trap')!.input;
  const iovecs = PRESETS.find((p) => p.id === 'many-iovecs')!.input;

  it('async I/O counts the aio_suspend() sleep as block time and shows the thread BLOCKED (M-io-systems-01)', () => {
    const cmp = compareMethods(spin);
    expect(cmp.models.async.summary.ioBlockTime).toBe(12);
    expect(cmp.models.async.app.map((s) => s.kind)).toEqual(['syscall', 'blocked']);
    const trace = simulate(spin, 'async');
    const sleep = trace.find((s) => s.narration.key === 'step.aio.suspend')!;
    expect(sleep.state.threadState).toBe('blocked');
    expect(sleep.marks).toEqual(['aio-suspend']);
  });

  it('a tie on total time names every fastest model (M-io-systems-01)', () => {
    expect(compareMethods(spin).fastestModels).toEqual(['blocking', 'async']);
    expect(compareMethods(PRESETS[0]!.input).fastestModels).toEqual(['async']);
  });

  it('O_NONBLOCK on the regular-file preset still blocks: no EAGAIN (M-io-systems-02)', () => {
    const cmp = compareMethods(iovecs, { regularFile: true });
    expect(cmp.models.nonblocking.summary).toEqual({
      ...cmp.models.blocking.summary,
      model: 'nonblocking',
    });
    const trace = simulate(iovecs, 'nonblocking', { regularFile: true });
    expect(trace.some((s) => s.state.lastReturn === 'eagain')).toBe(false);
    expect(trace[1]!.narration.key).toBe('step.nb.regular');
    expect(trace[1]!.state.threadState).toBe('blocked');
    expect(trace.at(-1)!.state.time).toBe(cmp.models.blocking.summary.totalTime);
    // other device classes keep the EAGAIN loop
    expect(simulate(iovecs, 'nonblocking').some((s) => s.state.lastReturn === 'eagain')).toBe(true);
  });

  it('an idle poll interval highlights its own wait line (L-io-systems-01)', () => {
    for (const s of simulate(spin, 'nonblocking'))
      if (s.narration.key === 'step.nb.idle') expect(s.marks).toEqual(['nb-idle']);
  });
});

describe('Fix16 io-interface narration', () => {
  const grid: IoInterfaceInput[] = [];
  for (const deviceWait of [0, 1, 3, 10])
    for (const appWork of [0, 1, 3, 4, 12, 20])
      for (const pollInterval of [1, 4, 6])
        grid.push({ ...DEFAULT_INPUT, deviceWait, appWork, pollInterval });
  const render = (loc: 'en' | 'zh-TW', key: StringKey, params?: Params) =>
    formatTemplate(strings[loc][key], params);

  it('L-U18-02: the last step of every mode states the total time', () => {
    for (const input of grid)
      for (const mode of MODES)
        for (const regularFile of [false, true]) {
          const last = simulate(input, mode, { regularFile }).at(-1)!;
          expect(render('en', last.narration.key, last.narration.params)).toMatch(/Total:? /);
          expect(render('zh-TW', last.narration.key, last.narration.params)).toMatch(/總(耗時|計)/);
        }
  });

  it('L-U18-03: a slice shorter than the interval works and then idles, and lights both lines', () => {
    const input = {
      ...DEFAULT_INPUT,
      deviceWait: 20,
      copyTime: 2,
      syscallCost: 2,
      pollInterval: 6,
      appWork: 7,
    };
    const partial = simulate(input, 'nonblocking').find(
      (s) => s.narration.key === 'step.nb.workIdle',
    )!;
    expect(partial.marks).toEqual(['nb-work', 'nb-idle']);
    expect(partial.narration.params).toMatchObject({ workSlice: 1, idle: 5, pollInterval: 6 });
    // a whole slice of work lights only the work line
    for (const s of simulate(input, 'nonblocking'))
      if (s.narration.key === 'step.nb.work') expect(s.marks).toEqual(['nb-work']);
    // the code no longer says work and waiting exclude each other
    expect(nonblockingCode.code).not.toMatch(/else wait/);
  });

  it('L-U18-04: data that is already buffered never "arrives" or waits for the device', () => {
    for (const input of grid.filter((g) => g.deviceWait === 0))
      for (const mode of IO_MODELS)
        for (const s of simulate(input, mode)) {
          expect(render('en', s.narration.key, s.narration.params)).not.toMatch(
            /arrives|device wait/,
          );
          expect(render('zh-TW', s.narration.key, s.narration.params)).not.toMatch(/抵達|裝置等待/);
        }
  });
});
