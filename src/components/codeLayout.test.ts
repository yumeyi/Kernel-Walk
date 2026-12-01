import { describe, expect, it } from 'vitest';
import { layoutLine } from './codeLayout';
import { tokenizeAsmLines, tokenizeCLines } from './highlightC';

const c = (line: string) => layoutLine(tokenizeCLines(line)[0]!);
const text = (tokens: { text: string }[]) => tokens.map((t) => t.text).join('');

describe('layoutLine', () => {
  it('keeps code without comments as one unwrapped run', () => {
    expect(c('    return NULL;')).toMatchObject({ kind: 'code' });
  });

  it('splits a trailing comment and preserves its aligned column', () => {
    const line = '    pthread_mutex_lock(&m);              /* mutex version only */';
    const l = c(line);
    expect(l.kind).toBe('trailing');
    if (l.kind !== 'trailing') return;
    expect(text(l.code)).toBe('    pthread_mutex_lock(&m);');
    expect(text(l.comment)).toBe('/* mutex version only */');
    // code + gap + comment reproduces the line, so the same-line column is exact.
    expect(text(l.code) + l.gap + text(l.comment)).toBe(line);
    expect(l.wrapIndent).toBe(8);
  });

  it('cuts a plain token that carries both code and padding', () => {
    const l = c('x = 1;   // one');
    expect(l.kind).toBe('trailing');
    if (l.kind !== 'trailing') return;
    expect(text(l.code)).toBe('x = 1;');
    expect(l.gap).toBe('   ');
    expect(l.wrapIndent).toBe(4);
  });

  it('treats comment-only lines (including block continuations) as wrappable prose', () => {
    const [a, b] = tokenizeCLines('  /* first\n     second */');
    expect(layoutLine(a!)).toMatchObject({ kind: 'comment', indent: 2 });
    expect(layoutLine(b!)).toMatchObject({ kind: 'comment', indent: 5 });
  });

  it('leaves comments in the middle of code alone', () => {
    expect(c('f(/* arg */ 1);')).toMatchObject({ kind: 'code' });
  });

  it('handles assembly comments', () => {
    const l = layoutLine(tokenizeAsmLines('    mov $1, %eax      # write')[0]!);
    expect(l.kind).toBe('trailing');
  });

  it('handles empty lines', () => {
    expect(layoutLine([])).toMatchObject({ kind: 'code', tokens: [] });
  });
});
