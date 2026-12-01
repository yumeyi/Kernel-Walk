import { describe, expect, it } from 'vitest';
import quiz from './quiz';
import {
  METRIC_INFO,
  BURSTS,
  cpuShare,
  DECISIONS,
  schedulesAt,
  TIMELINE,
  timelineMetrics,
} from './model';

describe('scheduling-basics model', () => {
  it('computes the metrics of the example timeline', () => {
    const m = timelineMetrics(TIMELINE.arrival, TIMELINE.segments);
    expect(m).toMatchObject({
      burst: 5,
      completion: 15,
      response: 4,
      turnaround: 13,
      waiting: 8,
      dispatchTotal: 2,
    });
    // waiting + burst = turnaround for a process without I/O
    expect(m.waiting + m.burst).toBe(m.turnaround);
  });

  it('handles an empty timeline without NaN or negatives', () => {
    const m = timelineMetrics(3, []);
    expect(m.turnaround).toBe(0);
    expect(m.waiting).toBe(0);
    expect(m.response).toBe(0);
  });

  it('non-preemptive systems schedule only when the running process gives up the CPU', () => {
    expect(DECISIONS.filter((d) => schedulesAt(d, false))).toEqual(['block', 'exit']);
    expect(DECISIONS.filter((d) => schedulesAt(d, true))).toEqual(DECISIONS);
  });

  it('CPU-bound uses the CPU far more than I/O-bound', () => {
    expect(cpuShare(BURSTS['cpu-bound'])).toBeGreaterThan(0.8);
    expect(cpuShare(BURSTS['io-bound'])).toBeLessThan(0.2);
  });

  it('formula texts agree with the computed timeline metrics', () => {
    const m = timelineMetrics(TIMELINE.arrival, TIMELINE.segments);
    const expected: Record<string, string> = {
      arrival: `= ${m.arrival}`,
      dispatch: `= ${m.dispatchTotal} ms`,
      response: `= ${m.response}`,
      waiting: `= ${m.waiting}`,
      turnaround: `= ${m.turnaround}`,
      burst: `= ${m.burst}`,
    };
    for (const [id, tail] of Object.entries(expected)) {
      const info = METRIC_INFO[id as keyof typeof METRIC_INFO];
      for (const loc of ['en', 'zh-TW'] as const) {
        expect(info.formula[loc].endsWith(tail), `${id}/${loc}`).toBe(true);
      }
    }
  });
  it('zh keeps CPU burst in English and uses the glossary term for preemptive', () => {
    // CPU burst stays English in zh-TW (CONTENT_GUIDE §2).
    expect(METRIC_INFO.burst.name['zh-TW']).toBe(METRIC_INFO.burst.name.en);
    const zh = JSON.stringify([METRIC_INFO, quiz]).match(/"zh-TW":"[^"]*"/g) ?? [];
    for (const z of zh) {
      expect(z).not.toMatch(/搶占式|CPU 執行時間/);
    }
  });
});
