import type { Scenario } from '../engine';
import { boot } from './boot';
import { keyPress } from './keyPress';
import { lockContention } from './lockContention';
import { memoryAccess } from './memoryAccess';
import { networkPacket } from './networkPacket';
import { readFile } from './readFile';
import { runProgram } from './runProgram';
import { timer } from './timer';
import { vmVsContainer } from './vmVsContainer';

/** Scenarios in display order. Add a scenario by writing a script and listing it here. */
export const SCENARIOS: readonly Scenario[] = [
  boot,
  runProgram,
  keyPress,
  readFile,
  memoryAccess,
  timer,
  lockContention,
  networkPacket,
  vmVsContainer,
] as unknown as readonly Scenario[];

export const SCENARIO_IDS = SCENARIOS.map((s) => s.id);

export function scenarioById(id: string): Scenario | undefined {
  return SCENARIOS.find((s) => s.id === id);
}
