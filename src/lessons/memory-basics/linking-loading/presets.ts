import type { ScenarioId } from './engine';

/** Each scenario is a preset walkthrough; `dlopen` is the edge case (the program decides when to load). */
export const PRESETS: { id: ScenarioId }[] = [
  { id: 'static' },
  { id: 'dynamic' },
  { id: 'dlopen' },
];
