import type { LaneTable, NarrationKey } from '@/components/laneTable';
import type { StringKey } from './strings';

/** Swimlane cell for every narration key (the type makes a new key without a cell a compile error). */
export const LANE: LaneTable<NarrationKey<StringKey>> = {
  'n.init': { msg: 'swimlane.cell.step' },
  'n.loadHead': { text: 'head' },
  'n.loadHeadPlain': { text: 'head' },
  'n.empty': { msg: 'swimlane.cell.step' },
  'n.notEmpty': { msg: 'swimlane.cell.step' },
  'n.loadNext': { text: 'next' },
  'n.loadNextFreed': { text: 'next', tone: 'warn' },
  'n.casOk': { text: 'CAS✓', tone: 'ok' },
  'n.casAba': { text: 'ABA', tone: 'warn' },
  'n.casAbaBenign': { text: 'ABA', tone: 'ok' },
  'n.casFail': { text: 'CAS✗', tone: 'warn' },
  'n.casFailPlain': { text: 'CAS✗', tone: 'warn' },
  'n.reuse': { msg: 'swimlane.cell.alloc' },
  'n.setNext': { msg: 'swimlane.cell.link' },
  'n.pushOk': { text: 'CAS✓', tone: 'ok' },
  'n.corruptDangling': { msg: 'swimlane.cell.step' },
  'n.corruptCycle': { msg: 'swimlane.cell.step' },
  'n.casAbaDangling': { text: 'ABA', tone: 'err' },
  'n.casAbaCycle': { text: 'ABA', tone: 'err' },
  'n.done': { msg: 'swimlane.cell.done' },
};
