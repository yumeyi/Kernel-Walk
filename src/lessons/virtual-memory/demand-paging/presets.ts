import type { ScenarioId } from './engine';

/** Each scenario is a preset walkthrough: the common case, the costly case, the error, and a cold start. */
export const PRESETS: { id: ScenarioId }[] = [
  { id: 'free-frame' },
  { id: 'victim' },
  { id: 'illegal' },
  { id: 'pure' },
];
