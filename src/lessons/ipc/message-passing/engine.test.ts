import { describe, expect, it } from 'vitest';
import { code } from './code';
import { LIMITS, inFlight, isSketch, simulate, type Action, type Config } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const send: Action = { kind: 'send' };
const q: Action = { kind: 'receive', who: 'Q' };
const r: Action = { kind: 'receive', who: 'R' };
const cfg = (over: Partial<Config> = {}): Config => ({
  addressing: 'direct',
  blockingSend: true,
  blockingReceive: true,
  capacity: 2,
  ...over,
});
const run = (a: Action[], c: Config) => simulate(a, c).at(-1)!;

describe('message passing', () => {
  it('capacity 0 with blocking send: the sender blocks until a receiver arrives (rendezvous)', () => {
    const t = run([send], cfg({ capacity: 0 }));
    expect(t.state.blockedSend).toBe(1);
    expect(t.narration.key).toBe('blk.sendRendezvous');
    const u = run([send, q], cfg({ capacity: 0 }));
    expect(u.state.blockedSend).toBeNull();
    expect(u.state.delivered).toEqual([{ to: 'Q', msg: 1 }]);
  });
  it('a bounded buffer blocks the sender only when full, and a receive unblocks it by moving its message in', () => {
    const c = cfg({ capacity: 2 });
    expect(run([send, send], c).state.blockedSend).toBeNull();
    const full = run([send, send, send], c);
    expect(full.state.blockedSend).toBe(3);
    expect(full.state.queue).toEqual([1, 2]);
    const after = run([send, send, send, q], c);
    expect(after.state.queue).toEqual([2, 3]);
    expect(after.state.blockedSend).toBeNull();
  });
  it('non-blocking calls highlight the O_NONBLOCK code, blocking ones the blocking code', () => {
    for (const blockingSend of [true, false]) {
      for (const blockingReceive of [true, false]) {
        const c = cfg({ blockingSend, blockingReceive, capacity: 2 });
        for (const s of simulate([q, send, send, send, q, q, q], c)) {
          for (const m of s.marks ?? []) {
            if (m.startsWith('send')) expect(m).toBe(blockingSend ? 'send' : 'send-nb');
            if (m.startsWith('receive')) expect(m).toBe(blockingReceive ? 'receive' : 'receive-nb');
          }
        }
      }
    }
    expect(isSketch(cfg({ addressing: 'indirect', capacity: 2 }))).toBe(false);
    expect(isSketch(cfg({ addressing: 'direct', capacity: 2 }))).toBe(true);
    expect(isSketch(cfg({ addressing: 'indirect', capacity: 0 }))).toBe(true);
  });

  it('an unbounded link never blocks the sender', () => {
    const t = run(
      Array.from({ length: 30 }, () => send),
      cfg({ capacity: 'unbounded' }),
    );
    expect(t.state.blockedSend).toBeNull();
    expect(t.state.queue).toHaveLength(30);
  });
  it('blocking receive waits for a message; the next send hands it over directly', () => {
    const t = run([q, send], cfg());
    expect(t.state.blockedRecv).toEqual([]);
    expect(t.state.delivered).toEqual([{ to: 'Q', msg: 1 }]);
    expect(t.narration.key).toBe('ok.sendWaiting');
    expect(run([q], cfg()).state.blockedRecv).toEqual(['Q']);
  });
  it('non-blocking operations never block: receive reports empty, send to a full buffer fails and the message is dropped', () => {
    const c = cfg({ blockingSend: false, blockingReceive: false });
    expect(run([q], c).state.empties).toBe(1);
    expect(run([q], c).state.blockedRecv).toEqual([]);
    const t = run([send, send, send], c);
    expect(t.state.dropped).toEqual([3]);
    expect(t.state.blockedSend).toBeNull();
  });
  it('with direct addressing only Q can receive; with a mailbox two receivers share it, FIFO', () => {
    expect(run([r], cfg()).narration.key).toBe('no.notAddressed');
    const c = cfg({ addressing: 'indirect', capacity: 'unbounded' });
    const t = run([q, r, send, send], c);
    expect(t.state.delivered).toEqual([
      { to: 'Q', msg: 1 },
      { to: 'R', msg: 2 },
    ]);
  });
  it('messages are delivered in order and never lost or duplicated (blocking, any capacity)', () => {
    for (const capacity of [0, 2, 'unbounded'] as const) {
      let seed = 3;
      const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
      const acts: Action[] = Array.from({ length: LIMITS.maxActions }, () =>
        rnd() < 0.5 ? send : rnd() < 0.5 ? q : r,
      );
      const c = cfg({ capacity, addressing: 'indirect' });
      const end = run(acts, c).state;
      const got = end.delivered.map((d) => d.msg);
      expect(got).toEqual([...got].sort((a, b) => a - b));
      expect(new Set(got).size).toBe(got.length);
      expect(got.length + inFlight(end)).toBe(end.next - 1);
    }
  });
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.actions, p.cfg)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('calls a blocked or unaddressed process cannot make highlight nothing', () => {
    const cases: [Action[], Config, string][] = [
      [[send, send], cfg({ capacity: 0 }), 'no.senderBlocked'],
      [[q, q], cfg(), 'no.receiverBlocked'],
      [[r], cfg(), 'no.notAddressed'],
    ];
    for (const [acts, c, key] of cases) {
      const t = run(acts, c);
      expect(t.narration.key).toBe(key);
      expect(t.state.last, key).toBeNull();
      expect(t.marks, key).toEqual([]);
    }
  });
});

describe('message-passing Fix16 L-U04-03', () => {
  it('with a non-blocking receive and capacity 0 the narration never calls it a rendezvous', () => {
    for (const addressing of ['direct', 'indirect'] as const) {
      const cfg = { addressing, blockingSend: true, blockingReceive: false, capacity: 0 } as const;
      const t = simulate([send, q], cfg);
      const keys = t.map((s) => s.narration.key);
      expect(keys, addressing).toContain('blk.sendNoBuffer');
      expect(keys, addressing).toContain('ok.recvFromBlocked');
      expect(
        keys.some((k) => k.includes('Rendezvous')),
        addressing,
      ).toBe(false);
      // both blocking: still the rendezvous
      const both = simulate([send, q], { ...cfg, blockingReceive: true }).map(
        (s) => s.narration.key,
      );
      expect(both, addressing).toEqual(
        expect.arrayContaining(['blk.sendRendezvous', 'ok.recvRendezvous']),
      );
    }
    for (const k of ['blk.sendNoBuffer', 'ok.recvFromBlocked'] as const) {
      expect(strings.en[k]).not.toMatch(/that is the rendezvous|\(a rendezvous\)/);
      expect(strings['zh-TW'][k]).toContain('不');
    }
  });
});
