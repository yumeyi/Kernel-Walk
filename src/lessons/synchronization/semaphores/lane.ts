import type { LaneTable, NarrationKey } from '@/components/laneTable';
import type { StringKey } from './strings';

/** Swimlane cell for every narration key (the type makes a new key without a cell a compile error). */
export const LANE: LaneTable<NarrationKey<StringKey>> = {
  'n.init': { msg: 'swimlane.cell.work' },
  'n.waitPass': { msg: 'swimlane.cell.acquire', tone: 'ok' },
  'n.waitBlock': { msg: 'swimlane.cell.wait', tone: 'warn' },
  'n.spin': { msg: 'swimlane.cell.spin', tone: 'warn' },
  'n.signal': { msg: 'swimlane.cell.signal' },
  'n.signalSpin': { msg: 'swimlane.cell.signal' },
  'n.signalWake': { msg: 'swimlane.cell.wake', tone: 'ok' },
  'n.leaveCs': { msg: 'swimlane.cell.work' },
  'n.work': { msg: 'swimlane.cell.work' },
  'n.blocked': { msg: 'swimlane.cell.blocked', tone: 'warn' },
  'n.done': { msg: 'swimlane.cell.done' },
  'n.violation': { msg: 'swimlane.cell.violation', tone: 'err' },
};
