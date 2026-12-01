import { expect, it } from 'vitest';
import { linesFor, parseMarkedCode } from './code';

it('strips //@marks, records 1-based lines, supports several marks per line', () => {
  const c = parseMarkedCode(`
int a = 0;      //@init
a++;            //@step,inc
return a;
`);
  expect(c.code).toBe('int a = 0;\na++;\nreturn a;');
  expect(c.marks).toEqual({ init: [1], step: [2], inc: [2] });
  expect(linesFor(c, ['inc', 'missing'])).toEqual([2]);
  expect(linesFor(c, undefined)).toEqual([]);
});

it('leaves ordinary // comments alone', () => {
  expect(parseMarkedCode('x = 1; // @ not a mark').code).toBe('x = 1; // @ not a mark');
});
