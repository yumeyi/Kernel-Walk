import { describe, expect, it } from 'vitest';
import { unusedMarks } from '@/lessons/_testMarks';
import { CODE } from './code';
import { ACCEPT_QUEUE_MAX, PHASES, SCENARIOS, TCP_CALLS, TCP_STATE, simulate } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('sockets', () => {
  it('TCP: the connected socket has its own state, and the peer FIN shows on it', () => {
    const t = simulate('tcp');
    const at = (k: string) => t.find((x) => x.narration.key === k)!.state.server;
    expect(at('tcp.acceptReturns').conn).toEqual({ fd: 4, state: 'established' });
    expect(at('tcp.sEof').conn).toEqual({ fd: 4, state: 'peer-closed' });
    expect(at('tcp.sClose').conn).toEqual({ fd: 4, state: 'last-ack', closed: true });
    expect(at('tcp.sClose').fds).toEqual([3]);
    expect(at('tcp.timeWait').conn).toBeUndefined();
    expect(TCP_STATE['peer-closed']).toBe('CLOSE-WAIT');
  });

  it('UDP: the forked client holds the inherited 3 and its own 4; hypothetical steps light no code', () => {
    const t = simulate('udp');
    const c = t.find((x) => x.narration.key === 'udp.cSocket')!.state.client;
    expect(c.fds).toEqual([3, 4]);
    for (const k of ['udp.lost', 'udp.noError'])
      expect(t.find((x) => x.narration.key === k)!.marks).toEqual([]);
  });

  it('tcpdemo.c opens a fresh socket after a failed connect() (POSIX)', () => {
    const src = CODE.tcp.code;
    expect(src).not.toMatch(/while \(connect\(s/);
    expect(src).toMatch(/close\(s\);[^\n]*failed connect/);
  });

  it('the TCP server calls socket → bind → listen → accept in order, and accept returns a NEW descriptor', () => {
    const t = simulate('tcp');
    const order = ['tcp.sSocket', 'tcp.sBind', 'tcp.sListen', 'tcp.sAccept'].map((k) =>
      t.findIndex((s) => s.narration.key === k),
    );
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order.every((i) => i > 0)).toBe(true);
    const states = t.map((s) => s.state.server.state);
    expect(states.indexOf('bound')).toBeLessThan(states.indexOf('listening'));
    const accepted = t.find((s) => s.narration.key === 'tcp.acceptReturns')!.state;
    expect(accepted.server.fds).toEqual([3, 4]);
    expect(accepted.server.state).toBe('listening'); // the listening socket stays available
  });
  it('the handshake completes before accept() returns; accept blocks until a client arrives', () => {
    const t = simulate('tcp');
    const blockedAt = t.findIndex((s) => s.state.serverBlocked);
    const connect = t.findIndex((s) => s.narration.key === 'tcp.cConnect');
    const handshake = t.findIndex((s) => s.narration.key === 'tcp.handshake');
    const returns = t.findIndex((s) => s.narration.key === 'tcp.acceptReturns');
    expect(blockedAt).toBeGreaterThan(0);
    expect(blockedAt).toBeLessThan(connect);
    expect(t[connect]!.state.backlog).toBe(0);
    expect(connect).toBeLessThan(handshake);
    expect(t[handshake]!.state.backlog).toBe(1);
    expect(handshake).toBeLessThan(returns);
    expect(t[handshake]!.state.client.state).toBe('established');
    expect(t[returns]!.state.serverBlocked).toBe(false);
  });
  it('request and reply arrive intact and the client, which closed first, ends in TIME-WAIT', () => {
    const end = simulate('tcp').at(-1)!.state;
    expect(end.received).toEqual({ server: ['GET /hello'], client: ['Hello, client!'] });
    expect(end.client.state).toBe('time-wait');
    expect(end.client.fds).toEqual([]);
  });

  it('TCP states follow RFC 9293 on both sides of the close (S-ipc-14)', () => {
    const t = simulate('tcp');
    const st = (k: string) => {
      const s = t.find((x) => x.narration.key === k)!.state;
      return [s.client.state, s.server.conn?.state ?? null];
    };
    expect(st('tcp.cConnect')[0]).toBe('connecting');
    expect(st('tcp.acceptReturns')).toEqual(['established', 'established']);
    expect(st('tcp.cClose')).toEqual(['fin-wait-1', 'established']);
    expect(st('tcp.sEof')).toEqual(['fin-wait-2', 'peer-closed']);
    expect(st('tcp.sClose')).toEqual(['fin-wait-2', 'last-ack']);
    expect(st('tcp.timeWait')).toEqual(['time-wait', null]);
    expect(t.find((x) => x.narration.key === 'tcp.timeWait')!.marks).toEqual([]);
    expect(TCP_STATE['fin-wait-1']).toBe('FIN-WAIT-1');
    expect(TCP_STATE.created).toBeUndefined();
  });

  it('a full accept queue (backlog + 1 on Linux) drops the SYN until accept() frees a place (S-ipc-14)', () => {
    const t = simulate('backlog');
    const at = (k: string) => t.find((x) => x.narration.key === k)!.state;
    expect(ACCEPT_QUEUE_MAX).toBe(2);
    expect(CODE.backlog.code).toContain('listen(ls, 1)');
    expect(at('backlog.c1').backlog).toBe(1);
    expect(at('backlog.c2').backlog).toBe(ACCEPT_QUEUE_MAX);
    const c3 = at('backlog.c3');
    expect(c3.backlog).toBe(ACCEPT_QUEUE_MAX);
    expect(c3.clientBlocked).toBe(true);
    expect(c3.client.more!.find((m) => m.fd === 5)!.state).toBe('connecting');
    expect(at('backlog.retry').clientBlocked).toBe(true);
    const acc = at('backlog.accept');
    expect(acc.backlog).toBe(1);
    expect(acc.serverSleeping).toBe(false);
    expect(acc.server.conn).toEqual({ fd: 4, state: 'established' });
    const done = t.at(-1)!.state;
    expect(done.clientBlocked).toBe(false);
    expect(done.client.more!.map((m) => m.state)).toEqual(['established', 'established']);
    for (const s of t) expect(s.state.backlog).toBeLessThanOrEqual(ACCEPT_QUEUE_MAX);
    // the server sleeps (not in accept()) until 2 s
    for (const s of t.slice(2, -2)) expect(s.state.serverSleeping).toBe(true);
  });
  it('UDP needs no listen/accept/connect and gives no error for a lost datagram', () => {
    const keys = simulate('udp').map((s) => s.narration.key as string);
    for (const banned of ['listen', 'accept', 'connect', 'Handshake'])
      expect(keys.some((k) => k.toLowerCase().includes(banned.toLowerCase()))).toBe(false);
    expect(simulate('udp').at(-1)!.narration.key).toBe('udp.noError');
    expect(simulate('udp').at(-1)!.state.received.client).toEqual(['pong']);
  });
  it('call table is consistent and phases advance monotonically', () => {
    expect(TCP_CALLS.filter((r) => r.note === 'pair').length).toBeGreaterThan(3);
    for (const sc of SCENARIOS) {
      const idx = simulate(sc)
        .slice(1)
        .map((s) => PHASES.indexOf(s.state.phase));
      expect([...idx].sort((a, b) => a - b)).toEqual(idx);
    }
  });
  it('every step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.id)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(CODE[p.id].marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('every code mark is highlighted by some step (no dead or orphaned //@ tags)', () => {
    for (const sc of SCENARIOS) expect(unusedMarks(CODE[sc], [simulate(sc)]), sc).toEqual([]);
  });
});
