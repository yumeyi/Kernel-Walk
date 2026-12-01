import type { Step, Trace } from '@/engine/trace';
import type { Params } from '@/i18n/locales';
import type { StringKey } from './strings';

/*
 * Three codes on short words, so every bit can be followed:
 *  - parity: 8 data bits + 1 even-parity bit. Detects every odd number of flipped bits.
 *  - crc:    8 data bits + a CRC of 3 or 4 bits. Computed with the bitwise (Horner) division
 *            reg = (reg · x + bit) mod G, fed the data followed by r zero bits; a received word is
 *            valid when feeding all of its bits leaves reg = 0. Detects every burst up to r bits.
 *  - hamming: Hamming(7,4) (optionally with an overall parity bit: SEC-DED, Hamming(8,4)).
 *            Parity bits sit at positions 1, 2 and 4; the syndrome of a single flipped bit is its position.
 * The user chooses which codeword bits (indices) get flipped in transit.
 */

export const MODES = ['parity', 'crc', 'hamming'] as const;
export type Mode = (typeof MODES)[number];
export const POLYS = ['1011', '10011'] as const;
export type Poly = (typeof POLYS)[number];
export const MAX_FLIPS = 4;

export interface CodeInput {
  mode: Mode;
  /** Data bits as a string of 0/1; length 8 (parity, crc) or 4 (hamming). */
  data: string;
  poly: Poly;
  /** Hamming only: add an overall parity bit (SEC-DED). */
  secded: boolean;
  /** Indices of the codeword bits flipped in transit. */
  flips: number[];
}

export type Verdict =
  'none' | 'ok' | 'detected' | 'undetected' | 'corrected' | 'miscorrected' | 'uncorrectable';

export type Stage = 'idle' | 'encode' | 'send' | 'receive' | 'check' | 'verdict';

export interface CodeState {
  index: number;
  stage: Stage;
  mode: Mode;
  /** Codeword as sent. */
  sent: string;
  /** Codeword as received (after the flips); equal to `sent` before the transmission step. */
  received: string;
  /** Label of each codeword bit, e.g. "d1", "p", "c2", "P0". */
  labels: string[];
  /** Indices currently highlighted (covered by the check being explained). */
  focus: number[];
  flips: number[];
  /** CRC shift register while dividing. */
  reg: string | null;
  /** Hamming syndrome once computed. */
  syndrome: number | null;
  verdict: Verdict;
  /** Hamming: codeword after the correction attempt. */
  repaired: string | null;
}

export const dataLength = (mode: Mode) => (mode === 'hamming' ? 4 : 8);
export const crcBits = (poly: Poly) => poly.length - 1;
export function codewordLength(i: Pick<CodeInput, 'mode' | 'poly' | 'secded'>): number {
  return i.mode === 'parity' ? 9 : i.mode === 'crc' ? 8 + crcBits(i.poly) : i.secded ? 8 : 7;
}

const cleanBits = (s: unknown, len: number) => {
  const t = String(s ?? '').replace(/[^01]/g, '');
  return (t + '0'.repeat(len)).slice(0, len);
};

export function normalize(raw: CodeInput): CodeInput {
  const mode: Mode = (MODES as readonly string[]).includes(raw?.mode) ? raw.mode : 'parity';
  const poly: Poly = raw?.poly === '10011' ? '10011' : '1011';
  const base = { mode, poly, secded: !!raw?.secded };
  const len = codewordLength(base);
  const flips = [
    ...new Set(
      (raw?.flips ?? [])
        .map((f) => Math.round(Number(f)))
        .filter((f) => Number.isFinite(f) && f >= 0 && f < len),
    ),
  ]
    .sort((a, b) => a - b)
    .slice(0, MAX_FLIPS);
  return { ...base, data: cleanBits(raw?.data, dataLength(mode)), flips };
}

const xorBits = (s: string) => [...s].reduce((a, c) => a ^ Number(c), 0);
const flipAt = (s: string, idx: number[]) =>
  [...s].map((c, i) => (idx.includes(i) ? (c === '0' ? '1' : '0') : c)).join('');

// ---- CRC helpers
export function crcStep(reg: string, bit: string, poly: Poly): { reg: string; xored: boolean } {
  const r = crcBits(poly);
  const out = reg[0] === '1';
  let next = (reg.slice(1) + bit).split('');
  if (out) {
    const low = poly.slice(1);
    next = next.map((c, i) => (c === low[i] ? '0' : '1'));
  }
  return { reg: next.join('').padEnd(r, '0').slice(0, r), xored: out };
}
export function crcOf(data: string, poly: Poly): string {
  let reg = '0'.repeat(crcBits(poly));
  for (const b of data + '0'.repeat(crcBits(poly))) reg = crcStep(reg, b, poly).reg;
  return reg;
}

// ---- Hamming helpers: positions 1..7 = p1 p2 d1 p4 d2 d3 d4
const DATA_POS = [3, 5, 6, 7];
const COVER: Record<number, number[]> = { 1: [1, 3, 5, 7], 2: [2, 3, 6, 7], 4: [4, 5, 6, 7] };
/** Codeword index of Hamming position p (1..7). */
const idxOf = (p: number, secded: boolean) => (secded ? p : p - 1);

export function hammingEncode(data: string, secded: boolean): string {
  const pos: number[] = Array.from({ length: 8 }, () => 0);
  DATA_POS.forEach((p, i) => (pos[p] = Number(data[i])));
  for (const k of [1, 2, 4])
    pos[k] = COVER[k]!.filter((p) => p !== k).reduce((a, p) => a ^ pos[p]!, 0);
  const seven = pos.slice(1).join('');
  return secded ? String(xorBits(seven)) + seven : seven;
}

export function simulate(raw: CodeInput): Trace<CodeState, StringKey> {
  const input = normalize(raw);
  const { mode, data, poly, secded } = input;
  const steps: Step<CodeState, StringKey>[] = [];
  let s: CodeState = {
    index: -1,
    stage: 'idle',
    mode,
    sent: '',
    received: '',
    labels: [],
    focus: [],
    flips: [],
    reg: null,
    syndrome: null,
    verdict: 'none',
    repaired: null,
  };
  const push = (patch: Partial<CodeState>, key: StringKey, params: Params, marks: string[]) => {
    s = { ...s, ...patch };
    Object.freeze(s.labels);
    Object.freeze(s.flips);
    Object.freeze(s.focus);
    Object.freeze(s);
    steps.push({ state: s, narration: { key, params }, marks });
  };
  const flipsNote = input.flips.length;

  if (mode === 'parity') {
    const p = xorBits(data);
    const sent = data + p;
    const labels = [...data].map((_, i) => `d${i + 1}`).concat('p');
    push(
      { stage: 'idle', sent: data, received: data, labels: labels.slice(0, 8) },
      'parity.start',
      { data },
      [],
    );
    push(
      { stage: 'encode', sent, received: sent, labels, focus: [8] },
      xorBits(data) === 1 ? 'parity.encodeOdd' : 'parity.encodeEven',
      { p },
      ['encode'],
    );
    const received = flipAt(sent, input.flips);
    push(
      { stage: 'send', received, flips: input.flips, focus: input.flips },
      flipsNote === 0 ? 'noise.none' : flipsNote === 1 ? 'noise.flipOne' : 'noise.flip',
      { n: flipsNote },
      [],
    );
    const ones = [...received].filter((c) => c === '1').length;
    const bad = ones % 2 === 1;
    push({ stage: 'check', focus: [] }, 'parity.check', { ones, ok: bad ? 0 : 1 }, ['check']);
    const verdict: Verdict = flipsNote === 0 ? 'ok' : bad ? 'detected' : 'undetected';
    push({ stage: 'verdict', verdict }, `verdict.${verdict}` as StringKey, { n: flipsNote }, [
      'check',
    ]);
    return steps;
  }

  if (mode === 'crc') {
    const r = crcBits(poly);
    let reg = '0'.repeat(r);
    push(
      {
        stage: 'idle',
        sent: data,
        received: data,
        labels: [...data].map((_, i) => `d${i + 1}`),
        reg,
      },
      'crc.start',
      { data, poly },
      [],
    );
    const feed = data + '0'.repeat(r);
    [...feed].forEach((b, i) => {
      const res = crcStep(reg, b, poly);
      reg = res.reg;
      push(
        { stage: 'encode', reg, focus: i < 8 ? [i] : [] },
        i >= 8
          ? res.xored
            ? 'crc.stepPadXor'
            : 'crc.stepPad'
          : res.xored
            ? 'crc.stepXor'
            : 'crc.step',
        { i: i + 1, bit: b, reg, z: i - 7 },
        ['crc-step'],
      );
    });
    const sent = data + reg;
    const labels = [...data].map((_, i) => `d${i + 1}`).concat([...reg].map((_, i) => `c${i + 1}`));
    push(
      { stage: 'encode', sent, received: sent, labels, focus: [...reg].map((_, i) => 8 + i) },
      'crc.done',
      { crc: reg },
      ['crc-step'],
    );
    const received = flipAt(sent, input.flips);
    push(
      { stage: 'send', received, flips: input.flips, focus: input.flips, reg: null },
      flipsNote === 0 ? 'noise.none' : flipsNote === 1 ? 'noise.flipOne' : 'noise.flip',
      { n: flipsNote },
      [],
    );
    reg = '0'.repeat(r);
    [...received].forEach((b, i) => {
      const res = crcStep(reg, b, poly);
      reg = res.reg;
      push(
        { stage: 'check', reg, focus: [i] },
        res.xored ? 'crc.verifyXor' : 'crc.verify',
        { i: i + 1, bit: b, reg },
        ['crc-verify'],
      );
    });
    const zero = /^0*$/.test(reg);
    const verdict: Verdict = flipsNote === 0 ? 'ok' : zero ? 'undetected' : 'detected';
    push(
      { stage: 'verdict', verdict, focus: [] },
      `verdict.${verdict}` as StringKey,
      { n: flipsNote, reg },
      ['crc-verify'],
    );
    return steps;
  }

  // hamming
  const sent = hammingEncode(data, secded);
  const labels = secded
    ? ['P0', 'p1', 'p2', 'd1', 'p4', 'd2', 'd3', 'd4']
    : ['p1', 'p2', 'd1', 'p4', 'd2', 'd3', 'd4'];
  // data bits sit at positions 3, 5, 6, 7; the parity positions are not known yet (shown as ·)
  const idleSeven = ['·', '·', data[0]!, '·', data[1]!, data[2]!, data[3]!].join('');
  const idleWord = secded ? '·' + idleSeven : idleSeven;
  push({ stage: 'idle', sent: idleWord, received: idleWord, labels }, 'ham.start', { data }, []);
  const revealed = [...idleWord];
  for (const k of [1, 2, 4]) {
    const idx = idxOf(k, secded);
    revealed[idx] = sent[idx]!;
    const word = revealed.join('');
    push(
      {
        stage: 'encode',
        sent: word,
        received: word,
        labels,
        focus: COVER[k]!.map((p) => idxOf(p, secded)),
      },
      'ham.encodeP',
      { k, covers: COVER[k]!, v: sent[idx]! },
      [`h-p${k}`],
    );
  }
  if (secded) {
    revealed[0] = sent[0]!;
    const word = revealed.join('');
    push(
      { stage: 'encode', sent: word, received: word, labels, focus: [0] },
      'ham.encode0',
      { v: sent[0]! },
      ['h-p0'],
    );
  }
  const received = flipAt(sent, input.flips);
  push(
    { stage: 'send', received, flips: input.flips, focus: input.flips },
    flipsNote === 0 ? 'noise.none' : flipsNote === 1 ? 'noise.flipOne' : 'noise.flip',
    { n: flipsNote },
    [],
  );
  const bitAt = (p: number) => Number(received[idxOf(p, secded)]);
  let syndrome = 0;
  for (const k of [1, 2, 4]) {
    const ok = COVER[k]!.reduce((a, p) => a ^ bitAt(p), 0) === 0;
    if (!ok) syndrome += k;
    push(
      { stage: 'check', focus: COVER[k]!.map((p) => idxOf(p, secded)), syndrome: null },
      ok ? 'ham.checkOk' : 'ham.checkBad',
      { k, covers: COVER[k]! },
      [`h-s${k}`],
    );
  }
  push({ stage: 'check', syndrome, focus: [] }, 'ham.syndrome', { s: syndrome }, ['h-syndrome']);
  if (secded) {
    const all = Array.from({ length: 8 }, (_, i) => i);
    push(
      { stage: 'check', focus: all },
      xorBits(received) === 0 ? 'ham.overallOk' : 'ham.overallBad',
      {},
      ['h-overall'],
    );
  }
  const overallOk = secded ? xorBits(received) === 0 : true;
  let repaired: string | null = null;
  let verdict: Verdict;
  if (syndrome === 0 && overallOk) {
    verdict = flipsNote === 0 ? 'ok' : 'undetected';
  } else if (secded && syndrome !== 0 && overallOk) {
    verdict = 'uncorrectable'; // two (or an even number of) errors: detected, not corrected
  } else if (secded && syndrome === 0 && !overallOk) {
    repaired = flipAt(received, [0]);
    verdict = repaired === sent ? 'corrected' : 'miscorrected';
  } else {
    repaired = flipAt(received, [idxOf(syndrome, secded)]);
    verdict = repaired === sent ? 'corrected' : 'miscorrected';
  }
  // Plain Hamming fixes in hamming_correct(); SECDED in its own branch of secded_decode().
  const fixMark = secded ? 'h-secded-fix' : 'h-correct';
  if (repaired !== null)
    push(
      { stage: 'check', repaired, focus: [syndrome === 0 ? 0 : idxOf(syndrome, secded)] },
      'ham.fix',
      { pos: syndrome === 0 ? 0 : syndrome },
      [syndrome === 0 ? 'h-fix0' : fixMark],
    );
  push(
    { stage: 'verdict', verdict, repaired, focus: [] },
    `verdict.${verdict}` as StringKey,
    { n: flipsNote },
    [
      verdict === 'uncorrectable'
        ? 'h-double'
        : verdict === 'corrected' || verdict === 'miscorrected'
          ? syndrome === 0
            ? 'h-fix0'
            : fixMark
          : secded
            ? 'h-overall'
            : 'h-syndrome',
    ],
  );
  return steps;
}
