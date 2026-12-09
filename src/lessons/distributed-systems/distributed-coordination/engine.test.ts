import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import convEn from './conventions.en.mdx?raw';
import convZh from './conventions.zh-TW.mdx?raw';
import { code } from './code';
import { ALGOS, LIMITS, messagesPerEntry, simulate, type Algo } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const last = (algo: Algo, n: number) => simulate({ algo, n }).at(-1)!.state;

describe('distributed mutual exclusion and election', () => {
  it('centralized: 3 messages per entry, 6 for two entries, independent of n', () => {
    for (const n of [3, 5, 6]) expect(last('central', n).total).toBe(6);
    expect(messagesPerEntry('central', 9)).toEqual({ best: 3, worst: 3 });
  });

  it('centralized: the second request is queued without a reply while the first process is inside', () => {
    const t = simulate({ algo: 'central', n: 4 });
    const queued = t.find((s) => s.narration.key === 'central.queue')!.state;
    expect(queued.status[2]).toBe('cs');
    expect(queued.status[1]).toBe('waiting');
    expect(queued.msgs).toEqual([{ from: 2, to: 1, label: 'REQUEST', count: 1 }]);
  });

  it('Ricart–Agrawala: 2(n − 1) messages per entry, 4(n − 1) for two; the smaller timestamp enters first', () => {
    for (const n of [3, 4, 5, 6]) {
      expect(last('ricart', n).total).toBe(4 * (n - 1));
      expect(messagesPerEntry('ricart', n)!.best).toBe(2 * (n - 1));
    }
    const t = simulate({ algo: 'ricart', n: 5 });
    const enters = t
      .filter((s) => s.narration.key === 'ra.enter')
      .map((s) => s.state.status.indexOf('cs') + 1);
    expect(enters).toEqual([2, 3]);
    // With n = 5 the idle processes P1, P4 and P5 each send their own OKs to P2 and P3.
    const reply = t.find((s) => s.narration.key === 'ra.reply')!;
    expect(reply.narration.params?.who).toEqual(['P1', 'P4', 'P5']);
    expect(
      reply.state.msgs.filter((m) => m.label === 'OK' && !m.noteKey).map((m) => m.from),
    ).toEqual([1, 4, 5]);
    // Message annotations are localized keys, never hard-coded English.
    for (const algo of ALGOS)
      for (const st of simulate({ algo, n: 6 }))
        for (const msg of st.state.msgs) {
          expect(msg.label).toMatch(/^[A-Z]+(\(ts=\d+\))?$/);
          if (msg.noteKey) expect(strings.en).toHaveProperty(msg.noteKey);
        }
  });

  it('no two processes are ever in the critical section at once, in any algorithm', () => {
    for (const algo of ALGOS)
      for (const n of [3, 4, 5, 6])
        for (const s of simulate({ algo, n }))
          expect(s.state.status.filter((x) => x === 'cs').length).toBeLessThanOrEqual(1);
  });

  it('token ring: 2 messages to serve P2 and P3 starting from P1 (no pass when nobody waits), at most n − 1 hops', () => {
    expect(last('token', 5).total).toBe(2);
    expect(messagesPerEntry('token', 5)).toEqual({ best: 0, worst: 4 });
  });

  it('bully: classic n = 5, P5 crashed, P2 initiates → 12 messages and P4 wins', () => {
    const f = last('bully', 5);
    expect(f.total).toBe(12);
    expect(f.special).toBe(4);
    expect(f.status).toEqual(['idle', 'idle', 'idle', 'leader', 'down']);
  });

  it('bully: other sizes (n = 3 → 2 messages, n = 4 → 6), and the highest live process always wins', () => {
    expect(last('bully', 3).total).toBe(2);
    expect(last('bully', 4).total).toBe(6);
    for (const n of [3, 4, 5, 6]) expect(last('bully', n).special).toBe(n - 1);
  });

  it('clamps n, tolerates unknown algorithms and never throws', () => {
    expect(simulate({ algo: 'central', n: 99 }).at(-1)!.state.n).toBe(LIMITS.maxN);
    expect(simulate({ algo: 'central', n: Number.NaN }).at(-1)!.state.n).toBe(LIMITS.minN);
    expect(simulate({ algo: 'nope' as Algo, n: 4 }).length).toBeGreaterThan(2);
  });

  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const n of [3, 6])
        for (const step of simulate({ ...p.input, n })) {
          expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
          for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
        }
  });
  it('summary steps highlight no code; one idle process and one lower process read in the singular', () => {
    for (const algo of ALGOS)
      for (let n = LIMITS.minN; n <= LIMITS.maxN; n++) {
        const t = simulate({ algo, n });
        for (const st of t) {
          if (/\.done$/.test(st.narration.key) && st.narration.key !== 'central.done')
            expect(st.marks, `${algo}/${n}: ${st.narration.key}`).toEqual([]);
          if (st.narration.key === 'ra.reply') expect(st.narration.params?.idle).not.toBe(1);
          if (st.narration.key === 'bully.coord') expect(st.narration.params?.cnt).not.toBe(1);
          // Fix4 phase 4 (plural class): "(1 message(s))" now has its own sentence
          if (st.narration.key === 'bully.noanswer') expect(st.narration.params?.cnt).not.toBe(1);
          if (st.narration.key === 'bully.noanswerOne') expect(st.narration.params?.cnt).toBe(1);
        }
      }
    expect(
      simulate({ algo: 'ricart', n: 3 }).some((st) => st.narration.key === 'ra.replyOne'),
    ).toBe(true);
    expect(strings.en['central.done']).toMatch(/^P2 leaves/);
  });

  // Fix4 M-distributed-systems-01: "0 to n − 1 messages" counted token passes only, and the
  // lesson text said both that the token keeps circulating and that it moves only when needed.
  it('token-ring cost separates token passes from request messages, everywhere', () => {
    for (const loc of ['en', 'zh-TW'] as const) {
      expect(strings[loc]['token.done']).not.toMatch(
        /between 0 and n − 1 messages|0 到 n − 1 個訊息/,
      );
      expect(strings[loc]['cmp.token']).toMatch(/token passes|次權杖傳遞/);
    }
    expect(contentEn).not.toMatch(/0 to \*n\* − 1 messages/);
    expect(contentEn).not.toMatch(/but the token keeps circulating when nobody wants it/);
    expect(contentZh).not.toMatch(/每次進入 \*\*0 到/);
    expect(convEn).toMatch(/Token ring: the token stays with its holder/);
    expect(convZh).toMatch(/權杖環（token ring）：權杖留在持有者那裡/);
  });
  // Fix4 L-distributed-systems-01
  it('the Ricart–Agrawala summary does not repeat the previous step’s entry', () => {
    expect(strings.en['ra.done']).toMatch(/^P3 leaves; it has no deferred reply/);
    expect(strings['zh-TW']['ra.done']).toMatch(/^P3 離開；/);
  });
  // Fix4 L-distributed-systems-02: the defer and take-over branches had no mark.
  it('the defer and take-over branch lines light up', () => {
    const ra = simulate({ algo: 'ricart', n: 5 }).find((s) => s.narration.key === 'ra.reply')!;
    expect(ra.marks).toContain('ra-defer');
    const bully = simulate({ algo: 'bully', n: 5 }).filter((s) =>
      s.narration.key.startsWith('bully.election'),
    );
    expect(bully.length).toBeGreaterThan(0);
    for (const s of bully) expect(s.marks).toContain('b-takeover');
    expect(code.marks['ra-defer']).toHaveLength(1);
    expect(code.marks['b-takeover']).toHaveLength(1);
  });
  // Fix4 L-distributed-systems-03: a process that got an OK kept "running an election".
  it('bully: a process that received OK gives way; only one process is electing at a time', () => {
    for (const n of [3, 4, 5, 6]) {
      const t = simulate({ algo: 'bully', n });
      for (const s of t)
        expect(s.state.status.filter((x) => x === 'electing').length).toBeLessThanOrEqual(1);
      const p2 = t.find(
        (s) => s.narration.key.startsWith('bully.election') && s.narration.params?.p === 3,
      );
      if (p2) expect(p2.state.status[1]).toBe('yielded');
      expect(t.at(-1)!.state.status).not.toContain('yielded');
    }
  });
});

// Fix16 L-U27-03: one live higher process answers OK: the sentence says one, not "the live ones … each of them"
describe('bully election with a single OK', () => {
  it('uses bully.electionOne, without plural pronouns', () => {
    const t = simulate({ algo: 'bully', n: 4 });
    expect(t[1]!.narration.key).toBe('bully.electionOne');
    expect(t[1]!.narration.params?.ok).toEqual(['P3']);
    expect(strings['zh-TW']['bully.electionOne']).not.toMatch(/它們/);
    expect(strings.en['bully.electionOne']).not.toMatch(/\b(them|ones)\b/);
    for (const n of [3, 4, 5, 6])
      for (const s of simulate({ algo: 'bully', n }))
        if (s.narration.key.startsWith('bully.election'))
          expect(s.narration.key === 'bully.electionOne').toBe(
            (s.narration.params?.ok as string[]).length === 1,
          );
  });
});
