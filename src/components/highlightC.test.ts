import { expect, it } from 'vitest';
import { tokenizeAsmLines, tokenizeC, tokenizeCLines, tokenizeLines } from './highlightC';

it('classifies keywords, types, calls, numbers, strings and comments', () => {
  const kinds = (s: string) =>
    tokenizeC(s)
      .filter((t) => t.kind !== 'plain')
      .map((t) => `${t.kind}:${t.text}`);
  expect(kinds('if (x == 0) return foo("hi", 0x1F); // done')).toEqual([
    'keyword:if',
    'number:0',
    'keyword:return',
    'fn:foo',
    'string:"hi"',
    'number:0x1F',
    'comment:// done',
  ]);
  expect(kinds('int n;')).toEqual(['type:int']);
  // The tokens always reassemble to the original line.
  const line = '  sum += a[i];   /* c */';
  expect(
    tokenizeC(line)
      .map((t) => t.text)
      .join(''),
  ).toBe(line);
});

it('handles multi-line block comments without misclassifying words inside them', () => {
  const src = [
    '/* SJF (non-preemptive): shortest burst first.',
    ' * for if return foo(bar) */',
    '_Thread_local int calls = 0;',
  ].join('\n');
  const lines = tokenizeCLines(src);
  expect(lines[0]).toEqual([{ kind: 'comment', text: src.split('\n')[0] }]);
  expect(lines[1]).toEqual([{ kind: 'comment', text: src.split('\n')[1] }]);
  expect(lines[2]!.filter((t) => t.kind !== 'plain').map((t) => `${t.kind}:${t.text}`)).toEqual([
    'keyword:_Thread_local',
    'type:int',
    'number:0',
  ]);
});

it('highlights preprocessor directives and angle-bracket includes', () => {
  const kinds = (s: string) =>
    tokenizeC(s)
      .filter((t) => t.kind !== 'plain')
      .map((t) => `${t.kind}:${t.text}`);
  expect(kinds('#include <pthread.h>')).toEqual(['preproc:#include', 'string:<pthread.h>']);
  expect(kinds('#define QUANTUM 4')).toEqual(['preproc:#define', 'number:4']);
});

it('highlights assembly instructions, registers, labels and comments, and supports plain mode', () => {
  const asm = tokenizeAsmLines('entry:\n  mov $1, %rax # sys_write\n  syscall');
  expect(asm[0]!.filter((t) => t.kind !== 'plain')).toEqual([{ kind: 'fn', text: 'entry:' }]);
  expect(asm[1]!.filter((t) => t.kind !== 'plain').map((t) => `${t.kind}:${t.text}`)).toEqual([
    'keyword:mov',
    'number:$1',
    'type:%rax',
    'comment:# sys_write',
  ]);
  expect(asm[2]!.filter((t) => t.kind !== 'plain')).toEqual([{ kind: 'keyword', text: 'syscall' }]);
  expect(tokenizeLines('plain text', 'plain')).toEqual([[{ kind: 'plain', text: 'plain text' }]]);
});
