import { describe, expect, it } from 'vitest';
import { unusedMarks } from '@/lessons/_testMarks';
import { crcCode, hammingCode, parityCode } from './code';
import {
  MODES,
  POLYS,
  codewordLength,
  crcBits,
  crcOf,
  hammingEncode,
  normalize,
  simulate,
  type CodeInput,
  type Poly,
  type Verdict,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const base: CodeInput = {
  mode: 'parity',
  data: '10110010',
  poly: '1011',
  secded: false,
  flips: [],
};
const verdict = (i: Partial<CodeInput>): Verdict =>
  simulate({ ...base, ...i }).at(-1)!.state.verdict;
const bitsOf = (n: number, len: number) => n.toString(2).padStart(len, '0');

describe('parity', () => {
  it('detects every odd number of flips and misses every even number', () => {
    for (let a = 0; a < 9; a++) {
      expect(verdict({ flips: [a] })).toBe('detected');
      for (let b = a + 1; b < 9; b++) expect(verdict({ flips: [a, b] })).toBe('undetected');
    }
    expect(verdict({ flips: [0, 1, 2] })).toBe('detected');
    expect(verdict({ flips: [] })).toBe('ok');
  });
});

describe('CRC', () => {
  it('the CRC of a known word (x³+x+1)', () => {
    // 11010011 · x³ mod 1011 computed by hand: 011
    expect(crcOf('11010011', '1011')).toBe('011');
  });

  it('a received codeword without errors leaves a zero register', () => {
    for (const poly of POLYS)
      for (let n = 0; n < 256; n += 7) {
        const data = bitsOf(n, 8);
        const t = simulate({ ...base, mode: 'crc', data, poly, flips: [] });
        expect(t.at(-1)!.state.verdict).toBe('ok');
        expect(t.at(-1)!.state.sent).toBe(data + crcOf(data, poly));
      }
  });

  it('detects every single-bit error and every burst up to the CRC length', () => {
    for (const poly of POLYS) {
      const len = codewordLength({ mode: 'crc', poly, secded: false });
      const r = crcBits(poly as Poly);
      for (let start = 0; start < len; start++)
        for (let burst = 1; burst <= r && start + burst <= len; burst++) {
          const flips = Array.from({ length: burst }, (_, k) => start + k);
          expect(verdict({ mode: 'crc', data: '11010011', poly, flips }), `${poly} ${flips}`).toBe(
            'detected',
          );
        }
    }
  });

  it('an error pattern equal to the generator is invisible', () => {
    expect(verdict({ mode: 'crc', data: '11010011', poly: '1011', flips: [0, 2, 3] })).toBe(
      'undetected',
    );
    expect(verdict({ mode: 'crc', data: '11010011', poly: '1011', flips: [4, 6, 7] })).toBe(
      'undetected',
    );
  });
});

describe('Hamming', () => {
  it('encodes the textbook example: data 1011 → 0110011', () => {
    expect(hammingEncode('1011', false)).toBe('0110011');
  });

  it('corrects every single-bit error for every data word, with and without SEC-DED', () => {
    for (const secded of [false, true])
      for (let d = 0; d < 16; d++) {
        const len = codewordLength({ mode: 'hamming', poly: '1011', secded });
        for (let f = 0; f < len; f++)
          expect(
            verdict({ mode: 'hamming', data: bitsOf(d, 4), secded, flips: [f] }),
            `${d}/${f}/${secded}`,
          ).toBe('corrected');
      }
  });

  it('the syndrome of a single flipped bit is its position', () => {
    for (let f = 0; f < 7; f++) {
      const t = simulate({ ...base, mode: 'hamming', data: '1011', flips: [f] });
      expect(t.at(-1)!.state.syndrome).toBe(f + 1);
    }
  });

  it('without SEC-DED, double errors are wrongly “corrected”; with SEC-DED they are detected', () => {
    for (let a = 0; a < 7; a++)
      for (let b = a + 1; b < 7; b++)
        expect(verdict({ mode: 'hamming', data: '1011', flips: [a, b] })).toBe('miscorrected');
    for (let a = 0; a < 8; a++)
      for (let b = a + 1; b < 8; b++)
        expect(verdict({ mode: 'hamming', data: '1011', secded: true, flips: [a, b] })).toBe(
          'uncorrectable',
        );
  });
});

describe('robustness and presets', () => {
  it('normalizes garbage and caps the flips', () => {
    const n = normalize({
      mode: 'x' as never,
      data: '1x2',
      poly: 'q' as never,
      secded: true,
      flips: [1, 1, 99, -1, 2, 3, 4, 5, 6],
    });
    expect(n.mode).toBe('parity');
    expect(n.data).toBe('10000000');
    expect(n.flips).toEqual([1, 2, 3, 4]);
    expect(() => simulate(null as never)).not.toThrow();
  });

  it('every mode and preset emits valid strings keys and marks of its own code', () => {
    const code = { parity: parityCode, crc: crcCode, hamming: hammingCode };
    for (const p of PRESETS)
      for (const s of simulate(p.input)) {
        expect(strings.en).toHaveProperty(s.narration.key);
        for (const m of s.marks ?? [])
          expect(code[p.input.mode].marks[m], `${p.id}:${m}`).toBeDefined();
      }
    for (const m of MODES) expect(PRESETS.some((p) => p.input.mode === m)).toBe(true);
  });

  it('the presets show what they claim', () => {
    const v = (id: string) =>
      simulate(PRESETS.find((p) => p.id === id)!.input).at(-1)!.state.verdict;
    expect(v('parity-one')).toBe('detected');
    expect(v('parity-two')).toBe('undetected');
    expect(v('crc-burst')).toBe('detected');
    expect(v('crc-miss')).toBe('undetected');
    expect(v('ham-one')).toBe('corrected');
    expect(v('ham-two')).toBe('miscorrected');
    expect(v('secded')).toBe('uncorrectable');
  });

  it('Hamming labels always match the bit values shown (placeholders only where a parity bit is unknown)', () => {
    for (const secded of [false, true])
      for (const step of simulate({ ...base, mode: 'hamming', data: '1011', secded, flips: [] })) {
        const st = step.state;
        expect(st.labels.length).toBe(st.sent.length);
        [...st.sent].forEach((c, i) => {
          if (c === '·') expect(/^[Pp]/.test(st.labels[i]!)).toBe(true);
          else if (st.stage === 'idle') expect(st.labels[i]!.startsWith('d')).toBe(true);
        });
      }
  });

  it('never throws for any combination of modes, polynomials, SEC-DED and up to 4 flips', () => {
    for (const mode of MODES)
      for (const poly of POLYS)
        for (const secded of [false, true]) {
          const len = codewordLength({ mode, poly, secded });
          for (let mask = 0; mask < 1 << len; mask++) {
            const flips = Array.from({ length: len }, (_, i) => i).filter((i) => mask & (1 << i));
            if (flips.length > 4) continue;
            for (const s of simulate({ mode, data: '10110010', poly, secded, flips }))
              expect(strings.en).toHaveProperty(s.narration.key);
          }
        }
  });

  it('SEC-DED: three flips are miscorrected, four flips with syndrome 0 are undetected', () => {
    expect(verdict({ mode: 'hamming', data: '1011', secded: true, flips: [1, 2, 4] })).toBe(
      'miscorrected',
    );
    expect(verdict({ mode: 'hamming', data: '1011', secded: true, flips: [1, 2, 4, 7] })).toBe(
      'undetected',
    );
  });
  it('every code mark is highlighted by some step (no dead or orphaned //@ tags)', () => {
    const ham = (secded: boolean, flips: number[]) =>
      simulate({ mode: 'hamming', data: '1011', poly: '1011', secded, flips });
    const extra = [ham(false, [3]), ham(true, [3]), ham(true, [0]), ham(true, [2, 5])];
    const all = [...PRESETS.map((p) => simulate(p.input)), ...extra];
    expect(unusedMarks(parityCode, all)).toEqual([]);
    expect(unusedMarks(crcCode, all)).toEqual([]);
    expect(unusedMarks(hammingCode, all)).toEqual([]);
    // A single-bit fix highlights the function that actually does it.
    const marks = (t: ReturnType<typeof ham>) => t.flatMap((x) => x.marks ?? []);
    expect(marks(ham(false, [3]))).toContain('h-correct');
    expect(marks(ham(false, [3]))).not.toContain('h-secded-fix');
    expect(marks(ham(true, [3]))).toContain('h-secded-fix');
    expect(marks(ham(true, [3]))).not.toContain('h-correct');
  });
  it('one flipped bit is narrated in the singular', () => {
    for (const p of PRESETS)
      for (const st of simulate(p.input)) {
        if (st.narration.key === 'noise.flip') expect(st.narration.params?.n).not.toBe(1);
        if (st.narration.key === 'noise.flipOne') expect(st.narration.params?.n).toBe(1);
      }
    expect(
      PRESETS.some((p) => simulate(p.input).some((st) => st.narration.key === 'noise.flipOne')),
    ).toBe(true);
    for (const v of Object.values(strings.en)) expect(v).not.toContain('(s)');
  });
});
