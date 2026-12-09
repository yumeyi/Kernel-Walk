import type { Params } from '@/i18n/locales';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import { PATH_SPEC } from '../io-performance/engine';
import { describe, expect, it } from 'vitest';
import { code } from './code';
import { PHASES, SCENARIOS, simulate, type ScenarioId } from './engine';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

function formatTemplate(template: string, params: Params = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? `{${k}}`));
}

describe('io-request-lifecycle walkthrough scenarios', () => {
  it('dma-miss traverses all 9 phases across 10 steps with 4 mode switches, 2 context switches, and 1 DMA transfer', () => {
    const trace = simulate('dma-miss');
    expect(trace).toHaveLength(10);
    const last = trace.at(-1)!.state;
    expect(last.phase).toBe('return');
    expect(last.modeSwitches).toBe(4);
    expect(last.contextSwitches).toBe(2);
    expect(last.dmaTransfers).toBe(1);
    expect(last.cpuCopies).toBe(1);
    expect(last.cacheState).toBe('cached');
    expect(last.userBufState).toBe('filled');
    expect(last.returnVal).toBe('4096');
    expect(last.isError).toBe(false);

    // P2 runs in user mode concurrently during hardware DMA
    const dmaStep = trace.find((s) => s.state.phase === 'device')!;
    expect(dmaStep.state.activeLayer).toBe('hardware');
    expect(dmaStep.state.activeArrow).toBe('dma-ram');
    expect(dmaStep.state.cpuContext).toBe('p2-user');
    expect(dmaStep.state.p1State).toBe('blocked');
    expect(dmaStep.state.p2State).toBe('running');
  });

  it('cache-hit fast path skips driver, wait queue, and hardware DMA completely', () => {
    const trace = simulate('cache-hit');
    expect(trace).toHaveLength(4);
    for (const step of trace) {
      expect(['driver', 'block', 'device', 'irq', 'wakeup']).not.toContain(step.state.phase);
      expect(['driver', 'hardware']).not.toContain(step.state.activeLayer);
    }
    const last = trace.at(-1)!.state;
    expect(last.modeSwitches).toBe(2);
    expect(last.contextSwitches).toBe(0);
    expect(last.dmaTransfers).toBe(0);
    expect(last.cpuCopies).toBe(1);
    expect(last.cacheState).toBe('hit');
    expect(last.returnVal).toBe('4096');
  });

  it('device-error aborts DMA, never caches bad block 99, skips user copy, and returns -1 (EIO)', () => {
    const trace = simulate('device-error');
    expect(trace).toHaveLength(9);
    const last = trace.at(-1)!.state;
    expect(last.blockNum).toBe(99);
    expect(last.ctrlStatus).toBe('ERR');
    expect(last.dmaState).toBe('abort');
    expect(last.cacheState).toBe('miss');
    expect(last.userBufState).toBe('unchanged');
    expect(last.dmaTransfers).toBe(0);
    expect(last.cpuCopies).toBe(0);
    expect(last.modeSwitches).toBe(4);
    expect(last.contextSwitches).toBe(2);
    expect(last.returnVal).toBe('-1 (EIO)');
    expect(last.isError).toBe(true);
  });

  // Fix16 L-U19-V-01: the user's -1 / errno appears only after the return to user mode
  it('a kernel-mode step shows the kernel return value -EIO, not the user-level -1 (EIO)', () => {
    for (const step of simulate('device-error'))
      if (step.state.cpuMode === 'kernel') expect(step.state.returnVal).not.toBe('-1 (EIO)');
    const retErr = simulate('device-error').find((s) => s.narration.key === 'err.retErr')!;
    expect(retErr.state.returnVal).toBe('-EIO');
  });

  // Fix16 L-U19-05, L-U19-06: zh names every process state in Chinese; full-width ！
  it('zh process states are all Chinese, and the DMA abort label ends with ！', () => {
    const zh = strings['zh-TW'];
    for (const k of ['running', 'blocked', 'ready', 'interrupted'] as const)
      expect(zh[`pstate.${k}`]).toMatch(/^[一-鿿]+$/);
    expect(zh['arrow.dmaAbort']).toBe('DMA 中止！');
  });
});

describe('io-request-lifecycle structural & string invariants', () => {
  it('shares summary, keeps counters monotonic, exercises 100% of code marks, and resolves all strings', () => {
    const seenMarks = new Set<string>();

    for (const scenario of SCENARIOS) {
      const trace = simulate(scenario);
      const sharedSummary = trace[0]!.state.summary;
      let prevMode = 0;
      let prevCtx = 0;
      let prevDma = 0;
      let prevCopy = 0;

      for (const step of trace) {
        const s = step.state;
        expect(s.summary).toBe(sharedSummary);
        expect(s.modeSwitches).toBeGreaterThanOrEqual(prevMode);
        expect(s.contextSwitches).toBeGreaterThanOrEqual(prevCtx);
        expect(s.dmaTransfers).toBeGreaterThanOrEqual(prevDma);
        expect(s.cpuCopies).toBeGreaterThanOrEqual(prevCopy);
        prevMode = s.modeSwitches;
        prevCtx = s.contextSwitches;
        prevDma = s.dmaTransfers;
        prevCopy = s.cpuCopies;

        const key = step.narration.key as StringKey;
        expect(strings.en).toHaveProperty(key);
        expect(strings['zh-TW']).toHaveProperty(key);
        expect(formatTemplate(strings.en[key], step.narration.params)).not.toMatch(/\{\w+\}/);
        expect(formatTemplate(strings['zh-TW'][key], step.narration.params)).not.toMatch(/\{\w+\}/);

        for (const m of step.marks ?? []) {
          expect(code.marks[m], `${scenario}:${m}`).toBeDefined();
          seenMarks.add(m);
        }
      }

      const last = trace.at(-1)!.state;
      expect(sharedSummary[scenario]).toEqual({
        steps: trace.length,
        modeSwitches: last.modeSwitches,
        contextSwitches: last.contextSwitches,
        dmaTransfers: last.dmaTransfers,
        cpuCopies: last.cpuCopies,
        returnVal: last.returnVal,
      });
    }

    expect(seenMarks).toEqual(new Set(Object.keys(code.marks)));
    expect(PRESETS.map((p) => p.id)).toEqual([...SCENARIOS]);

    for (const phase of PHASES) {
      const k = `phase.${phase}` as StringKey;
      expect(strings.en[k]).not.toMatch(/^\d+\./);
      expect(strings['zh-TW'][k]).not.toMatch(/^\d+\./);
    }

    for (const s of [...simulate('dma-miss'), ...simulate('cache-hit')]) {
      expect(s.state.isError).toBe(false);
    }
    const errTrace = simulate('device-error');
    const faultIdx = errTrace.findIndex((s) => s.state.phase === 'device');
    expect(faultIdx).toBeGreaterThan(0);
    errTrace.forEach((s, idx) => {
      expect(s.state.isError).toBe(idx >= faultIdx);
    });
  });

  it('defaults invalid scenario inputs gracefully without throwing', () => {
    expect(() => simulate('invalid' as ScenarioId)).not.toThrow();
    expect(simulate('invalid' as ScenarioId)[0]!.state.scenario).toBe('dma-miss');
  });
});

describe('io-request-lifecycle lesson text', () => {
  it('agrees with I/O Performance that plain sendfile() still makes one CPU copy', () => {
    // Regression: the text once said sendfile() removes the copy.
    expect(PATH_SPEC.sendfile.cpuCopies).toBe(1);
    expect(PATH_SPEC['sendfile-sg'].cpuCopies).toBe(0);
    expect(contentEn).toContain('still makes one CPU copy unless');
    expect(contentZh).toContain('否則仍有一次 CPU 複製');
  });
});

describe('Fix4 io-request-lifecycle findings', () => {
  const lineOf = (m: string) => code.code.split('\n')[code.marks[m]![0]! - 1]!;

  it('the aborted DMA highlights the fault line, not the 4096 B copy (M-io-systems-20)', () => {
    const fault = simulate('device-error').find((s) => s.narration.key === 'err.fault')!;
    expect(fault.marks).toEqual(['hw-fault']);
    expect(lineOf('hw-fault')).toMatch(/abort DMA/);
    for (const s of simulate('device-error'))
      if (s.state.dmaState === 'abort') expect(s.marks).not.toContain('hw-dma');
  });

  it('the process an ISR interrupts stays the current one, not READY (L-io-systems-35)', () => {
    for (const id of SCENARIOS) {
      for (const s of simulate(id)) {
        if (s.state.cpuContext === 'isr') {
          expect(s.state.p2State).toBe('interrupted');
          for (const loc of ['en', 'zh-TW'] as const)
            expect(strings[loc][s.narration.key]).not.toMatch(/`P2` \(`READY`\)|`P2`（`READY`）/);
        }
      }
    }
  });

  it('the req.err check is highlighted when sys_read() resumes (L-io-systems-34)', () => {
    expect(lineOf('kern-check')).toMatch(/req\.err != 0/);
    for (const id of ['dma-miss', 'device-error'] as const) {
      const wake = simulate(id).find((s) => s.state.phase === 'wakeup')!;
      expect(wake.marks).toContain('kern-check');
    }
  });
});
