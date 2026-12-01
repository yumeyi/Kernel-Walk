import type { ScenarioId } from './engine';

/** Each scenario is a preset walkthrough. The first is the classic example; `nested` is the edge case. */
export const PRESETS: { id: ScenarioId }[] = [
  { id: 'device' },
  { id: 'syscall' },
  { id: 'exception' },
  { id: 'nested' },
];
