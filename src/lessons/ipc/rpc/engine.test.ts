import { describe, expect, it } from 'vitest';
import { code } from './code';
import {
  LIMITS,
  decodeInt,
  duplicateExecutions,
  encodeInt,
  isIdempotent,
  simulate,
  type Action,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const inc = (fault: Action['fault']): Action => ({ op: 'increment', fault });
const run = (a: Action[], sem: 'atLeastOnce' | 'atMostOnce') => simulate(a, sem).at(-1)!;

describe('RPC semantics', () => {
  it('without faults both semantics execute each call exactly once', () => {
    for (const sem of ['atLeastOnce', 'atMostOnce'] as const) {
      const t = run([inc('none'), inc('none'), inc('none')], sem);
      expect(t.state.counter).toBe(3);
      expect(duplicateExecutions(t.state)).toBe(0);
      expect(t.state.messages).toBe(6);
    }
  });
  it('a get() call highlights the get stub and the narration names the procedure', () => {
    for (const sem of ['atLeastOnce', 'atMostOnce'] as const) {
      const get = run([{ op: 'getBalance', fault: 'none' }], sem);
      expect(get.marks).toEqual(['call-get']);
      expect(get.narration.params?.op).toBe('get()');
      expect(run([inc('none')], sem).marks).toEqual(['call']);
      expect(run([{ op: 'getBalance', fault: 'lostRequest' }], sem).narration.params?.op).toBe(
        'get()',
      );
    }
    for (const k of ['call.ok', 'call.lostRequest'] as const) {
      expect(strings.en[k]).toContain('{op}');
      expect(strings['zh-TW'][k]).toContain('{op}');
    }
    // The server functions the retry steps highlight do not themselves contain an increment.
    const lines = code.code.split('\n');
    for (const m of ['server-alo', 'server-amo', 'call-get']) {
      for (const l of code.marks[m]!) expect(lines[l - 1]).not.toMatch(/counter \+=/);
    }
  });

  it('a lost request is harmless to retry under both semantics', () => {
    for (const sem of ['atLeastOnce', 'atMostOnce'] as const) {
      const t = run([inc('lostRequest')], sem);
      expect(t.state.counter).toBe(1);
      expect(t.state.executions[1]).toBe(1);
      expect(t.state.messages).toBe(3);
    }
  });
  it('a lost reply under at-least-once executes the non-idempotent call twice; at-most-once does not', () => {
    const bad = run([inc('none'), inc('lostReply')], 'atLeastOnce');
    expect(bad.state.counter).toBe(3); // one increment applied twice
    expect(bad.state.executions[2]).toBe(2);
    expect(duplicateExecutions(bad.state)).toBe(1);
    expect(bad.narration.key).toBe('call.lostReplyRerun');
    const good = run([inc('none'), inc('lostReply')], 'atMostOnce');
    expect(good.state.counter).toBe(2);
    expect(good.state.executions[2]).toBe(1);
    expect(good.narration.key).toBe('call.lostReplyCached');
    expect(good.state.clientSees).toBe(2); // the cached reply is the value of the first execution
    expect(good.state.messages).toBe(2 + 4);
  });
  it('an idempotent read is safe to retry even under at-least-once', () => {
    expect(isIdempotent('getBalance')).toBe(true);
    expect(isIdempotent('increment')).toBe(false);
    const atLeast = run([inc('none'), { op: 'getBalance', fault: 'lostReply' }], 'atLeastOnce');
    expect(atLeast.state.counter).toBe(1);
    expect(atLeast.state.clientSees).toBe(1);
    expect(atLeast.state.executions[2]).toBe(2);
    expect(atLeast.narration.key).toBe('call.lostReplyRerunIdempotent');
    const atMost = run([inc('none'), { op: 'getBalance', fault: 'lostReply' }], 'atMostOnce');
    expect(atMost.state.counter).toBe(1);
    expect(atMost.state.clientSees).toBe(1);
    expect(atMost.state.executions[2]).toBe(1);
    expect(atMost.narration.key).toBe('call.lostReplyCachedIdempotent');
  });
  it('the reply cache only grows under at-most-once, and the call count is bounded', () => {
    expect(
      Object.keys(run([inc('none'), inc('lostReply')], 'atLeastOnce').state.replyCache),
    ).toHaveLength(0);
    expect(
      Object.keys(run([inc('none'), inc('lostReply')], 'atMostOnce').state.replyCache),
    ).toHaveLength(2);
    expect(
      simulate(
        Array.from({ length: 100 }, () => inc('lostReply')),
        'atMostOnce',
      ),
    ).toHaveLength(LIMITS.maxActions + 1);
  });
  it('marshaling: big-endian bytes round-trip and reading with the wrong byte order gives a different number', () => {
    expect(encodeInt(258, 'big')).toEqual(['00', '00', '01', '02']);
    expect(encodeInt(258, 'little')).toEqual(['02', '01', '00', '00']);
    for (const v of [0, 1, 255, 258, 65536, 0xdeadbeef, 0xffffffff]) {
      expect(decodeInt(encodeInt(v, 'big'), 'big')).toBe(v);
      expect(decodeInt(encodeInt(v, 'little'), 'little')).toBe(v);
    }
    expect(decodeInt(encodeInt(258, 'big'), 'little')).toBe(0x02010000);
    expect(decodeInt(encodeInt(0x01020304, 'big'), 'little')).toBe(0x04030201);
    expect(encodeInt(-5, 'big')).toEqual(['00', '00', '00', '00']);
    expect(encodeInt(NaN, 'big')).toEqual(['00', '00', '00', '00']);
    expect(encodeInt(2 ** 40, 'big')).toEqual(['ff', 'ff', 'ff', 'ff']);
  });
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.actions, p.semantics)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
});
