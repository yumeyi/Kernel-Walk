import type { ScenarioId } from './engine';

/** Classic trap-and-emulate first, then the case where it breaks, then the fix. */
export const PRESETS: { id: ScenarioId }[] = [
  { id: 'trap' },
  { id: 'sensitive' },
  { id: 'translate' },
];
