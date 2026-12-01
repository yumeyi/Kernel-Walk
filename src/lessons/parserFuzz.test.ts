import { describe, expect, it } from 'vitest';

const HOSTILE = [
  '',
  ' ',
  ',,,;;;\n\n',
  '1 '.repeat(100000),
  '9'.repeat(5000),
  '-5 -6',
  '1e400',
  '0x'.repeat(2000),
  'P1:'.repeat(50000),
  '😀'.repeat(1000),
  '__proto__ constructor',
  'w1,'.repeat(50000),
  'r9999999999,w9999999999=1,f99999999999,'.repeat(5000),
  'alloc A 999999999999,free A,'.repeat(5000),
  '(((((((((('.repeat(5000),
  '0'.repeat(100000) + '1',
];
const report: string[] = [];

describe('text parsers survive hostile text', () => {
  const all = import.meta.glob<Record<string, unknown>>(
    [
      './*/*/*.ts',
      '!./_templates/**',
      '!./**/*.test.ts',
      '!./**/strings.ts',
      '!./**/presets.ts',
      '!./**/code.ts',
      '!./**/meta.ts',
      '!./**/quiz.ts',
      '!./_testkit.ts',
    ],
    { eager: true },
  );
  for (const [file, mod] of Object.entries(all)) {
    for (const [name, fn] of Object.entries(mod)) {
      if (!/^parse/.test(name) || typeof fn !== 'function') continue;
      it(`${file} ${name}`, () => {
        for (const h of HOSTILE) {
          const t0 = performance.now();

          try {
            (fn as (s: string) => unknown)(h);
          } catch (e) {
            report.push(
              `${file} ${name} THROW on ${JSON.stringify(h.slice(0, 20))}: ${(e as Error).message}`,
            );
            continue;
          }
          const ms = performance.now() - t0;
          if (ms > 500)
            report.push(
              `${file} ${name} SLOW ${Math.round(ms)}ms on ${JSON.stringify(h.slice(0, 20))}`,
            );
        }
      });
    }
  }
  it('every parser stayed fast and never threw', () => {
    // Output length is deliberately not asserted here: parsers return everything they understand and each
    // engine's normalize() caps the count and clamps the values (covered by extremeInputs.test.ts).
    expect(report).toEqual([]);
  });
});
