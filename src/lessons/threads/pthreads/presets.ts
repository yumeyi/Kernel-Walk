import type { ScenarioId } from './engine';

/** Each scenario is a preset walkthrough: the classic example first, then the bug, its fix and detach. */
export const PRESETS: { id: ScenarioId }[] = [
  { id: 'basic' },
  { id: 'bug' },
  { id: 'fix' },
  { id: 'detach' },
];
