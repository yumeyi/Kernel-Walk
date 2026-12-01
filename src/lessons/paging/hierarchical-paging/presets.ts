import type { ScenarioId } from './engine';

/** Each scenario is a preset walkthrough. The first is the classic textbook example; `fault` is the edge case. */
export const PRESETS: { id: ScenarioId }[] = [
  { id: 'two-level' },
  { id: 'four-level' },
  { id: 'five-level' },
  { id: 'huge' },
  { id: 'fault' },
];
