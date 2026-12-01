import type { ScenarioId } from './engine';

/** The basic mechanism first, then the memory dimension, then the cost of nested translation. */
export const PRESETS: { id: ScenarioId }[] = [{ id: 'exit' }, { id: 'ept' }, { id: 'walk' }];
