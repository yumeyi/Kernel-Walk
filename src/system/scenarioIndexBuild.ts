import { LOCALES } from '@/i18n/locales';
import { buildSystemTrace } from './engine';
import type { ScenarioIndexData } from './scenarioIndex';
import { SCENARIOS } from './scenarios';
import { strings, type StringKey } from './strings';

const localized = (key: StringKey) =>
  Object.fromEntries(
    LOCALES.map((l) => [l, strings[l][key]]),
  ) as ScenarioIndexData['scenarios'][number]['title'];

/**
 * Runs every scenario once and records, per lesson, the first variant and step that cites it.
 * Test-only: the result is checked into scenarioIndex.data.json (scenarioIndex.test.ts keeps it
 * current) so lesson pages never load the engine, the scripts or the narration strings.
 */
export function buildScenarioIndexData(): ScenarioIndexData {
  const lessons: ScenarioIndexData['lessons'] = {};
  for (const sc of SCENARIOS) {
    const seen = new Set<string>();
    for (const cores of [1, 2] as const) {
      sc.variants.forEach((variant, vi) => {
        buildSystemTrace(sc, { cores, variant }).forEach((s, i) => {
          for (const id of s.state.lessons) {
            if (seen.has(id)) continue;
            seen.add(id);
            (lessons[id] ??= []).push({
              scenario: sc.id,
              variant: vi === 0 ? '' : variant,
              step: i + 1,
              ...(cores === 2 ? { cores: 2 } : {}),
            });
          }
        });
      });
    }
  }
  return {
    scenarios: SCENARIOS.map((sc) => ({
      id: sc.id,
      title: localized(sc.title),
      variants:
        sc.variants.length > 1
          ? Object.fromEntries(sc.variants.map((v) => [v, localized(sc.variantLabel(v))]))
          : {},
    })),
    lessons: Object.fromEntries(Object.entries(lessons).sort(([a], [b]) => a.localeCompare(b))),
  };
}
