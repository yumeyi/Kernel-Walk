/** One frame of a lesson's playback. Views render `state`; nothing else. */
export interface Narration<K extends string = string> {
  /** Key in the lesson's string table. */
  key: K;
  params?: Record<string, string | number | readonly (string | number)[]>;
}

export interface Step<S, K extends string = string, M extends string = string> {
  state: S;
  narration: Narration<K>;
  /** Names of code marks (see parseMarkedCode) to highlight in the CodePanel. */
  marks?: readonly M[];
}

export type Trace<S, K extends string = string, M extends string = string> = readonly Step<
  S,
  K,
  M
>[];
