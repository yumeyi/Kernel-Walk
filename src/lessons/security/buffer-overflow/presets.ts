import type { ScenarioId } from './engine';

/** The first is the intended use; the others show the same program under hostile input. */
export const PRESETS: { id: ScenarioId }[] = [{ id: 'normal' }, { id: 'crash' }, { id: 'hijack' }];
