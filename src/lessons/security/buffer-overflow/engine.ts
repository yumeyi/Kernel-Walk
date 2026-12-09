import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type ScenarioId = 'normal' | 'crash' | 'hijack';
export const SCENARIOS: ScenarioId[] = ['normal', 'crash', 'hijack'];

export type Phase = 'setup' | 'copy' | 'return' | 'result';
export const PHASES: Phase[] = ['setup', 'copy', 'return', 'result'];

export type WordId = 'buf0' | 'buf1' | 'rbp' | 'ret' | 'caller';
export interface Word {
  id: WordId;
  /** Byte offset from the start of buf. */
  off: number;
  /** Eight bytes, lowest address first (little-endian value order). */
  bytes: readonly number[];
  /** Differs from what the program put there before the copy. */
  corrupt: boolean;
}

export interface State {
  phase: Phase;
  words: readonly Word[];
  /** Bytes copied so far (including the terminating zero once reached). */
  copied: number;
  input: readonly number[];
  pc: 'main' | 'greet' | 'unlock' | 'fault';
  outcome: 'ok' | 'crash' | 'hijack' | null;
  /** Word written by this step, for highlighting. */
  written: WordId | null;
}

/** Fixed, made-up addresses for display. */
export const ADDR = {
  buf: 0x7ffe1000,
  /** Where greet() returns to: the instruction after the call in main. */
  returnTo: 0x401230,
  /** The address of unlock(), a function that is already part of the program. */
  unlock: 0x401196,
  savedRbp: 0x7ffe1040,
} as const;
export const BUF_SIZE = 16;
const GARBAGE = 0xcc;

const le = (v: number, n = 8): number[] =>
  Array.from({ length: n }, (_, i) => Math.floor(v / 2 ** (8 * i)) & 0xff);

/** Little-endian bytes → value as a 16-digit hex string. */
export const valueHex = (bytes: readonly number[]): string =>
  '0x' +
  [...bytes]
    .reverse()
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

const ascii = (s: string): number[] => [...s].map((c) => c.charCodeAt(0));
const repeat = (b: number, n: number): number[] => Array.from({ length: n }, () => b);

export const INPUTS: Record<ScenarioId, number[]> = {
  normal: ascii('Hi, Ada!'),
  crash: repeat(0x41, 32),
  // 24 filler bytes reach the return address; the three low address bytes follow. strcpy’s own
  // terminating zero then lands in byte 3, which already was zero.
  hijack: [...repeat(0x41, 24), ...le(ADDR.unlock).slice(0, 3)],
};

const WORD_IDS: WordId[] = ['buf0', 'buf1', 'rbp', 'ret', 'caller'];

function initialWords(): Word[] {
  const contents: number[][] = [
    repeat(GARBAGE, 8),
    repeat(GARBAGE, 8),
    le(ADDR.savedRbp),
    le(ADDR.returnTo),
    [2, 0, 0, 0, 0, 0, 0, 0],
  ];
  return WORD_IDS.map((id, i) => ({ id, off: i * 8, bytes: contents[i]!, corrupt: false }));
}

const COPY_KEY: Record<WordId, StringKey> = {
  buf0: 'step.copyBuf',
  buf1: 'step.copyBuf',
  rbp: 'step.copyRbp',
  ret: 'step.copyRet',
  caller: 'step.copyCaller',
};

/** Pure and deterministic: the scenario fixes the input bytes. */
export function simulate(scenario: ScenarioId): Trace<State, StringKey> {
  const input = INPUTS[scenario];
  const stream = [...input, 0]; // strcpy copies the terminating zero too
  const original = initialWords();
  const base = { input, outcome: null, written: null } as const;
  const steps: Step<State, StringKey>[] = [];
  const push = (
    s: State,
    key: StringKey,
    params: Record<string, string | number>,
    marks: string[],
  ) => steps.push({ state: s, narration: { key, params }, marks });

  let words: Word[] = original;
  // Before the call only main's frame exists; greet()'s frame appears with the call.
  push(
    {
      ...base,
      phase: 'setup',
      words: original.filter((w) => w.id === 'caller'),
      copied: 0,
      pc: 'main',
    },
    'step.init',
    { len: input.length, size: BUF_SIZE },
    ['init'],
  );
  words = words.map((w) => ({ ...w, bytes: [...w.bytes] }));
  push(
    { ...base, phase: 'setup', words, copied: 0, pc: 'greet' },
    'step.call',
    { ret: valueHex(original[3]!.bytes), rbp: valueHex(original[2]!.bytes), size: BUF_SIZE },
    ['call'],
  );

  const chunks = Math.ceil(stream.length / 8);
  for (let k = 0; k < chunks; k++) {
    const part = stream.slice(k * 8, k * 8 + 8);
    const id = WORD_IDS[k]!;
    words = words.map((w, i) => {
      if (i !== k) return w;
      const bytes = w.bytes.map((b, j) => (j < part.length ? part[j]! : b));
      return { ...w, bytes, corrupt: bytes.some((b, j) => b !== original[i]!.bytes[j]) };
    });
    const copied = Math.min(stream.length, (k + 1) * 8);
    push(
      { ...base, phase: 'copy', words, copied, pc: 'greet', written: id },
      // a lone byte is the terminating zero; say so instead of '1 bytes (offsets 8–8)'
      COPY_KEY[id] === 'step.copyBuf' && part.length === 1 ? 'step.copyBufOne' : COPY_KEY[id],
      { n: part.length, copied, from: k * 8, to: k * 8 + part.length - 1 },
      ['copy'],
    );
  }

  const over = Math.max(0, stream.length - BUF_SIZE);
  push(
    { ...base, phase: 'copy', words, copied: stream.length, pc: 'greet' },
    over > 0 ? 'step.copyOver' : 'step.copyFit',
    { total: stream.length, size: BUF_SIZE, over },
    ['copy'],
  );

  const ret = words[3]!;
  const target = valueHex(ret.bytes);
  const rbp = valueHex(words[2]!.bytes);
  push(
    { ...base, phase: 'return', words, copied: stream.length, pc: 'greet' },
    // words[4] is the caller's own data above the return address: only a longer overflow reaches it
    !words[2]!.corrupt ? 'step.leave' : words[4]!.corrupt ? 'step.leaveBad' : 'step.leaveBadRbp',
    { rbp },
    ['return'],
  );
  const outcome: State['outcome'] = !ret.corrupt
    ? 'ok'
    : target === valueHex(le(ADDR.unlock))
      ? 'hijack'
      : 'crash';
  const pc: State['pc'] = outcome === 'ok' ? 'main' : outcome === 'hijack' ? 'unlock' : 'fault';
  push(
    { ...base, phase: 'return', words, copied: stream.length, pc },
    ret.corrupt ? 'step.retBad' : 'step.ret',
    { target },
    ['return'],
  );
  push(
    { ...base, phase: 'result', words, copied: stream.length, pc, outcome },
    outcome === 'ok'
      ? 'step.resultOk'
      : outcome === 'hijack'
        ? 'step.resultHijack'
        : 'step.resultCrash',
    { target },
    [outcome === 'ok' ? 'done' : outcome === 'hijack' ? 'unlock' : 'return'],
  );
  return steps;
}
