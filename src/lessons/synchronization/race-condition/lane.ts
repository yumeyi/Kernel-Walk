import type { NarrationKey } from '@/components/laneTable';
import type { StringKey } from './strings';

/**
 * Swimlane cell text for every narration key (a full `Record`, so a new key without a cell is a
 * compile error). Cells name the instruction in the learner's language; `null` means "no cell
 * text" (the start step has no action).
 */
export const LANE: Record<NarrationKey<StringKey, 'step.'>, StringKey | null> = {
  'step.init': null,
  'step.lock': 'lane.lock',
  'step.load': 'lane.load',
  'step.inc': 'lane.add',
  'step.dec': 'lane.sub',
  'step.store': 'lane.store',
  'step.unlock': 'lane.unlock',
  'step.blocked': 'lane.blocked',
  'step.done': 'lane.done',
};
