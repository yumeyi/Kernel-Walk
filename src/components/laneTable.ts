import type { MessageKey } from '@/i18n/messages';
import type { SwimlaneEvent } from './ThreadSwimlane';

export type LaneTone = NonNullable<SwimlaneEvent['tone']>;

/** How one narration key looks as a cell in the thread swimlane: literal text or a site-wide message. */
export type LaneCell = ({ text: string } | { msg: MessageKey }) & { tone?: LaneTone };

/**
 * Every narration key of a lesson mapped to its swimlane cell. Typed as a full `Record` over the
 * lesson's narration keys, so adding a key to `strings.ts` without deciding its swimlane cell is a
 * type error (a missing case used to fall through to a neutral default).
 */
export type LaneTable<K extends string> = Record<K, LaneCell>;

/** Narration keys of a lesson: its string keys with the given prefix (usually `n.`). */
export type NarrationKey<K extends string, P extends string = 'n.'> = Extract<K, `${P}${string}`>;

export function laneCell<K extends string>(
  table: LaneTable<K>,
  key: string | undefined,
  tg: (key: MessageKey) => string,
): { label: string; tone: LaneTone } {
  const cell = key !== undefined ? (table as Record<string, LaneCell | undefined>)[key] : undefined;
  if (!cell) return { label: '', tone: 'normal' };
  return { label: 'text' in cell ? cell.text : tg(cell.msg), tone: cell.tone ?? 'normal' };
}
