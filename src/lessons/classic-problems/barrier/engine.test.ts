import { describe, expect, it } from 'vitest';
import { translate } from '@/i18n/locales';
import {
  explore,
  LIMITS,
  N,
  ranThisRound,
  ROUNDS,
  SCENARIOS,
  roundsDone,
  scenario,
  simulate,
} from './engine';
import { codeFor } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('barrier engine', () => {
  it('the generation counter makes the barrier reusable; without it a thread can lap the others', () => {
    const ok = explore('correct');
    expect(ok.violation).toBe(false);
    expect(ok.deadlock).toBe(false);
    expect(ok.completes).toBe(true);
    expect(ok.truncated).toBe(false);
    const bad = explore('broken');
    expect(bad.violation).toBe(true);
    expect(bad.deadlock).toBe(false);
  });

  it('the last arrival releases everyone and starts a new generation', () => {
    const rep = (t: number, n: number) => Array.from({ length: n }, () => ({ thread: t }));
    const s = simulate([...rep(0, 6), ...rep(1, 6), ...rep(2, 9)], 'correct').at(-1)!.state;
    expect(s.vars.count).toBe(0);
    expect(s.vars.gen).toBe(1);
    expect(s.threads[0]!.status).toBe('retry');
    expect(s.threads[1]!.status).toBe('retry');
    expect(roundsDone(s)).toEqual([0, 0, 1]);
  });

  it('broadcast names the woken threads as a locale list, singular for one (phase 4 class)', () => {
    const rep = (t: number, n: number) => Array.from({ length: n }, () => ({ thread: t }));
    const trace = simulate([...rep(0, 6), ...rep(1, 6), ...rep(2, 9)], 'correct');
    const b = trace.find((s) => s.narration.key === 'n.broadcast')!.narration;
    expect(Array.isArray(b.params!.m)).toBe(true);
    expect(translate(strings['zh-TW'], b.key, b.params, '、')).toMatch(/T1、T2/);
    expect(translate(strings.en, b.key, b.params, ', ')).toMatch(
      /the 2 sleeping threads \(T1, T2\) all become ready/,
    );
    expect(translate(strings.en, b.key, { who: 'T3', m: ['T1'], n: 1 }, ', ')).toMatch(
      /the one sleeping thread \(T1\) becomes/,
    );
  });

  it('every thread passes the barrier exactly ROUNDS times in a complete run', () => {
    // run round-robin until everybody is done
    const actions: { thread: number }[] = [];
    for (let i = 0; i < LIMITS.maxActions; i++) {
      const st = simulate(actions, 'correct').at(-1)!.state;
      const scn = scenario('correct');
      const pick = [0, 1, 2]
        .map((k) => (i + k) % N)
        .find((th) => {
          const t = st.threads[th]!;
          return (
            (t.status === 'run' || t.status === 'retry') && scn.threads[th]![t.pc] !== undefined
          );
        });
      if (pick === undefined) break;
      actions.push({ thread: pick });
    }
    const end = simulate(actions, 'correct').at(-1)!.state;
    expect(roundsDone(end)).toEqual(Array.from({ length: N }, () => ROUNDS));
    expect(end.vars.gen).toBe(ROUNDS);
    expect(end.violated).toBe(false);
  });

  it('presets behave as documented; the counterexample replays', () => {
    for (const p of PRESETS) {
      expect(simulate(p.actions, p.scenario).at(-1)!.state.violated, p.id).toBe(p.violation);
    }
    const path = explore('broken').violationPath!;
    expect(
      simulate(
        path.map((thread) => ({ thread })),
        'broken',
      ).at(-1)!.state.violated,
    ).toBe(true);
  });

  it('never throws and respects LIMITS', () => {
    const wild = Array.from({ length: 500 }, (_, i) => ({ thread: i % 5 }));
    for (const id of SCENARIOS) expect(simulate(wild, id)).toHaveLength(LIMITS.maxActions + 1);
  });

  it('valid strings; every operation has a marked source line', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      const code = codeFor(p.scenario);
      for (const step of simulate(p.actions, p.scenario)) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    }
    for (const id of SCENARIOS) {
      const code = codeFor(id);
      scenario(id).threads.forEach((ops, t) =>
        ops.forEach((_, i) =>
          expect(code.marks[`t${t + 1}-${i}`], `${id}:t${t + 1}-${i}`).toBeDefined(),
        ),
      );
    }
  });

  // M-classic-problems-03: a thread queued at lock(m) was told it gets m “again” and re-checks
  it('a thread that queued at the entrance just gets m, it does not re-check a condition', () => {
    for (const id of SCENARIOS) {
      const order = [0, 0, 1, 1, 0, 0, 0, 0, 1];
      const t = simulate(
        order.map((thread) => ({ thread })),
        id,
      );
      expect(t[4]!.narration.key, id).toBe('n.lockBlock');
      expect(t[9]!.narration).toEqual({ key: 'n.lockAcquire', params: { who: 'T2', m: 'm' } });
    }
  });

  // L-classic-problems-08: “jumps to step 8” read like the player's step number
  it('jump narration names a line of the card, not a step', () => {
    for (const lang of ['en', 'zh-TW'] as const)
      for (const k of ['n.jump', 'n.jumpNot', 'n.goto'] as const)
        expect(strings[lang][k], `${lang} ${k}`).not.toMatch(/\bstep\b|步/);
  });

  // Fix13 L-barrier-02: the card numbers 1–8 differ from the code panel's line numbers.
  it('jump narration says the line number is on the thread card', () => {
    for (const k of ['n.jump', 'n.jumpNot', 'n.goto'] as const) {
      expect(strings.en[k], k).toMatch(/line \{to\} of its card|next line of its card, \{to\}/);
      expect(strings['zh-TW'][k], k).toContain('卡片上的');
    }
  });

  it('the unlock after a broadcast names the woken threads that now compete for the mutex', () => {
    for (const p of PRESETS) {
      for (const step of simulate(p.actions, p.scenario)) {
        const k = step.narration.key;
        if (k !== 'n.unlock' && k !== 'n.unlockRetry') continue;
        const retrying = step.state.threads.some((t) => t.status === 'retry');
        expect(k).toBe(retrying ? 'n.unlockRetry' : 'n.unlock');
      }
    }
    expect(strings.en['n.unlockRetry']).toContain('{next}');
    expect(strings['zh-TW']['n.unlockRetry']).toContain('{next}');
  });
});

// Fix16 M-U11-05: the card struck through every line above the pc, including lines a jump skipped
// (count = 0, gen += 1, broadcast for a thread that slept; the wait for the last arrival).
describe('barrier: lines run this round', () => {
  const lines = (s: Set<number>) => [...s].sort((a, b) => a - b).map((i) => i + 1);
  const correct = PRESETS.find((p) => p.id === 'correct')!;
  const broken = PRESETS.find((p) => p.id === 'broken')!;
  it('a woken thread has not run the last arrival’s lines', () => {
    const actions = [...correct.actions, { thread: 0 }, { thread: 0 }, { thread: 0 }];
    const trace = simulate(actions, 'correct');
    expect(lines(ranThisRound(trace, trace.length - 1, 0))).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  it('the last arrival skipped the wait', () => {
    const trace = simulate(correct.actions, 'correct');
    // the step where some thread's conditional jump (line 5) goes to line 8
    const at = trace.findIndex(
      (s, i) =>
        i > 0 &&
        s.state.threads.some((t, th) => t.pc === 7 && trace[i - 1]!.state.threads[th]!.pc === 4),
    );
    expect(at).toBeGreaterThan(0);
    const who = correct.actions[at - 1]!.thread;
    expect(lines(ranThisRound(trace, at, who))).toEqual([1, 2, 3, 4, 5]);
  });
  it('broken: a thread that jumps to unlock did not broadcast', () => {
    const trace = simulate(broken.actions, 'broken');
    let seen = 0;
    for (let i = 1; i < trace.length; i++) {
      const a = broken.actions[i - 1]!;
      const before = trace[i - 1]!.state.threads[a.thread]!;
      const after = trace[i]!.state.threads[a.thread]!;
      if (before.pc === 5 && after.pc === 7 && after.iter === before.iter) {
        seen++;
        expect(ranThisRound(trace, i, a.thread).has(6)).toBe(false);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('a new round starts with nothing struck', () => {
    const trace = simulate(correct.actions, 'correct');
    for (let th = 0; th < N; th++) {
      const st = trace.at(-1)!.state.threads[th]!;
      if (st.pc === 0) expect(ranThisRound(trace, trace.length - 1, th).size).toBe(0);
    }
  });
});
