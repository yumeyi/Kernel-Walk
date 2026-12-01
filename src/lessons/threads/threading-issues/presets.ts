import type { ScenarioId } from './engine';

/** Each scenario is a preset walkthrough; fork/exec is the classic first question, the cancel pair is the contrast. */
export const PRESETS: { id: ScenarioId }[] = [
  { id: 'fork' },
  { id: 'async' },
  { id: 'deferred' },
  { id: 'signal' },
  { id: 'tls' },
];
