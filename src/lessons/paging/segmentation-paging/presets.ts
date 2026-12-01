import type { ScenarioId } from './engine';

/** Each scenario is a preset walkthrough; `segmented` is the textbook shape, the others are edge cases. */
export const PRESETS: { id: ScenarioId }[] = [
  { id: 'segmented' },
  { id: 'flat' },
  { id: 'limit-fault' },
  { id: 'page-fault' },
];
