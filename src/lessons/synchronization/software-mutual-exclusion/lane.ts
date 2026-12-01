import type { LaneTable, NarrationKey } from '@/components/laneTable';
import type { StringKey } from './strings';

/** Swimlane cell for every narration key (the type makes a new key without a cell a compile error). */
export const LANE: LaneTable<NarrationKey<StringKey>> = {
  'n.init': { msg: 'swimlane.cell.rem' },
  'n.set': { msg: 'swimlane.cell.write' },
  'n.read': { msg: 'swimlane.cell.read' },
  'n.pass': { msg: 'swimlane.cell.pass' },
  'n.spin': { msg: 'swimlane.cell.spin', tone: 'warn' },
  'n.spinIdle': { msg: 'swimlane.cell.spin', tone: 'err' },
  'n.enterCs': { msg: 'swimlane.cell.cs', tone: 'ok' },
  'n.setEnterCs': { msg: 'swimlane.cell.cs', tone: 'ok' },
  'n.leaveCs': { msg: 'swimlane.cell.exit' },
  'n.rem': { msg: 'swimlane.cell.rem' },
  'n.violation': { msg: 'swimlane.cell.violation', tone: 'err' },
  'n.setViolation': { msg: 'swimlane.cell.violation', tone: 'err' },
};
