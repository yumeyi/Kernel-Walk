import { describe, expect, it } from 'vitest';
import { lessonById } from '@/lessons/registry';
import { buildSystemTrace } from './engine';
import { SCENARIO_IDS, scenarioById } from './scenarios';
import { lessonsInScenarios, scenarioHref, scenarioLabel, scenarioLinksFor } from './scenarioIndex';
import { buildScenarioIndexData } from './scenarioIndexBuild';

describe('scenario index', () => {
  // The runtime reads a checked-in copy so lesson pages never load the engine.
  // After changing a scenario, regenerate it with `npx vitest run src/system/scenarioIndex -u`.
  it('checked-in data matches the scenarios', async () => {
    await expect(`${JSON.stringify(buildScenarioIndexData(), null, 2)}\n`).toMatchFileSnapshot(
      './scenarioIndex.data.json',
    );
  });

  it('every linked step really cites the lesson', () => {
    const ids = lessonsInScenarios();
    expect(ids.size).toBeGreaterThan(30);
    for (const id of ids) {
      expect(lessonById(id), id).toBeDefined();
      const links = scenarioLinksFor([id]);
      expect(links.length, id).toBeGreaterThan(0);
      for (const l of links) {
        const sc = scenarioById(l.scenario)!;
        const trace = buildSystemTrace(sc, {
          cores: l.cores ?? 1,
          variant: l.variant || sc.variants[0]!,
        });
        expect(trace[l.step - 1]!.state.lessons, `${id} → ${l.scenario} step ${l.step}`).toContain(
          id,
        );
      }
    }
  });

  it('includes dual-core-only lessons with cores=2 in the href', () => {
    const mpSched = scenarioLinksFor(['multiprocessor-scheduling']);
    expect(mpSched.length).toBeGreaterThan(0);
    expect(mpSched.every((l) => l.cores === 2)).toBe(true);
    expect(scenarioHref('en', mpSched[0]!)).toContain('cores=2');

    const mpArch = scenarioLinksFor(['multiprocessor-architecture']);
    const lc = mpArch.find((l) => l.scenario === 'lock-contention');
    expect(lc?.cores).toBe(2);
    expect(scenarioHref('en', lc!)).toContain('cores=2');
  });

  it('lists the scenarios that cite the interrupts lesson in scenario order', () => {
    const links = scenarioLinksFor(['interrupts']);
    const ids = links.map((l) => l.scenario);
    expect(ids).toEqual(SCENARIO_IDS.filter((id) => ids.includes(id)));
    expect(ids).toContain('read-file');
    const rf = links.find((l) => l.scenario === 'read-file')!;
    expect(scenarioHref('zh-TW', rf)).toBe(`/zh-TW/system?scenario=read-file&step=${rf.step}`);
  });

  it('uses a non-default variant only when the default never cites the lesson', () => {
    const swap = scenarioLinksFor(['swap-space']);
    expect(swap).toEqual([
      expect.objectContaining({ scenario: 'memory-access', variant: 'fault' }),
    ]);
    expect(scenarioLabel(swap[0]!, 'en').variant).toMatch(/swap/i);
    expect(scenarioHref('en', swap[0]!)).toMatch(
      /^\/en\/system\?scenario=memory-access&variant=fault&step=\d+$/,
    );
  });

  it('merges a chapter’s lessons into one link per scenario', () => {
    const links = scenarioLinksFor(['process-states', 'context-switch', 'scheduling-queues']);
    expect(new Set(links.map((l) => l.scenario)).size).toBe(links.length);
    expect(scenarioLinksFor(['no-such-lesson'])).toEqual([]);
  });
});
