import type { LaneTable, NarrationKey } from '@/components/laneTable';
import type { StringKey } from './strings';

/** Swimlane cell for every narration key (the type makes a new key without a cell a compile error). */
export const LANE: LaneTable<NarrationKey<StringKey>> = {
  'n.init': { msg: 'swimlane.cell.step' },
  'n.initSc': { msg: 'swimlane.cell.step' },
  'n.storeBuffered': { msg: 'swimlane.cell.buffered' },
  'n.storeSc': { msg: 'swimlane.cell.write' },
  'n.load': { msg: 'swimlane.cell.step' },
  'n.loadForward': { msg: 'swimlane.cell.step' },
  'n.loadStale': { msg: 'swimlane.cell.step' },
  'n.fence': { text: 'fence', tone: 'ok' },
  'n.fenceBlocked': { msg: 'swimlane.cell.wait', tone: 'warn' },
  'n.drain': { msg: 'swimlane.cell.drain', tone: 'ok' },
  'n.jumpTakenCs': { msg: 'swimlane.cell.cs', tone: 'ok' },
  'n.jumpTakenWait': { msg: 'swimlane.cell.spin', tone: 'warn' },
  'n.jumpNotCs': { msg: 'swimlane.cell.cs', tone: 'ok' },
  'n.jumpNotNext': { msg: 'swimlane.cell.step' },
  'n.leaveCs': { msg: 'swimlane.cell.step' },
  'n.violation': { msg: 'swimlane.cell.violation', tone: 'err' },
  'n.nothing': { msg: 'swimlane.cell.step' },
  'n.done': { msg: 'swimlane.cell.done' },
};
