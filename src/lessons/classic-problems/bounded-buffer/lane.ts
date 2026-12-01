import type { LaneTable, NarrationKey } from '@/components/laneTable';
import type { StringKey } from './strings';

/** Swimlane cell for every narration key (the type makes a new key without a cell a compile error). */
export const LANE: LaneTable<NarrationKey<StringKey>> = {
  'n.init': { msg: 'swimlane.cell.done' },
  'n.produce': { msg: 'swimlane.cell.produce' },
  'n.consume': { msg: 'swimlane.cell.consume' },
  'n.insert': { msg: 'swimlane.cell.put', tone: 'ok' },
  'n.overflow': { msg: 'swimlane.cell.overflow', tone: 'err' },
  'n.remove': { msg: 'swimlane.cell.get', tone: 'ok' },
  'n.underflowConsume': { msg: 'swimlane.cell.underflow', tone: 'err' },
  'n.underflow': { msg: 'swimlane.cell.underflow', tone: 'err' },
  'n.waitPass': { msg: 'swimlane.cell.acquire' },
  'n.waitBlock': { msg: 'swimlane.cell.wait', tone: 'warn' },
  'n.signal': { msg: 'swimlane.cell.signal' },
  'n.signalWake': { msg: 'swimlane.cell.wake', tone: 'ok' },
  'n.blocked': { msg: 'swimlane.cell.blocked', tone: 'warn' },
  'n.done': { msg: 'swimlane.cell.done' },
};
