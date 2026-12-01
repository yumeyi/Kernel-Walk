import { describe, expect, it } from 'vitest';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { cycleSingleInstance, findCycles, normalize, verdictOf } from './engine';
import meta from './meta';
import { PRESETS } from './presets';
import quiz from './quiz';

describe('resource-allocation-graph lesson text', () => {
  it('Fix8: conventions state how assignments and requests are capped', () => {
    // one type with 2 instances: P0 holds 1 and asks for 3, P1 and P2 ask to hold 1 each
    const g = normalize({
      instances: [2],
      processes: 3,
      request: [[3], [0], [0]],
      assign: [[1], [1], [1]],
    });
    expect(g.assign).toEqual([[1], [1], [0]]);
    expect(g.request[0]).toEqual([1]);
    expect(conventions_en).toContain('later processes lose theirs first');
    expect(conventions_en).toContain('its instances minus what the process already holds');
    expect(conventions_zh).toContain('實例數減去它已持有的數量');
  });

  it('Fix14 M-resource-allocation-graph-01: what matters is the resources on the cycle, not in the graph', () => {
    // R3 has two instances but is off the cycle P1 → R2 → P2 → R1 → P1: certain deadlock.
    const mixed = {
      instances: [1, 1, 2],
      processes: 3,
      request: [
        [0, 1, 0],
        [1, 0, 0],
        [0, 0, 0],
      ],
      assign: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
    };
    const cycles = findCycles(mixed).cycles;
    expect(cycleSingleInstance(mixed, cycles)).toBe(true);
    expect(verdictOf(mixed)).toBe('deadlock');
    // the quiz's try-it preset: every cycle passes through a resource with several instances
    const safe = PRESETS.find((p) => p.id === 'cycle-safe')!.graph;
    expect(cycleSingleInstance(safe, findCycles(safe).cycles)).toBe(false);
    expect(verdictOf(safe)).toBe('cycle-safe');
    expect(content_en).toContain('- **One instance for every resource on the cycle**:');
    expect(content_en).toContain('- **A resource on the cycle has several instances**:');
    expect(content_zh).toContain('- **環上的每種資源都只有一個實例**：');
    expect(content_zh).toContain('- **環上某種資源有多個實例**：');
    expect(quiz[1]!.prompt.en).toBe(
      'Every cycle in the graph passes through a resource type with several instances. What can you conclude?',
    );
    expect(quiz[1]!.tryIt).toEqual({ preset: 'cycle-safe' });
    expect(meta.summary.en).toContain('only when every resource on it has a single instance');
    expect(meta.summary['zh-TW']).toContain(
      '只有在環上每種資源都只有一個實例時，光憑環就能斷定死結',
    );
  });
});
