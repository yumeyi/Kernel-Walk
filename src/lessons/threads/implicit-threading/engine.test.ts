import { describe, expect, it } from 'vitest';
import { translate } from '@/i18n/locales';
import { codeFor } from './code';
import {
  LIMITS,
  MODES,
  N_RANGE,
  buildTasks,
  compare,
  metrics,
  normalize,
  simulate,
  type Input,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const preset = (id: string): Input => PRESETS.find((p) => p.id === id)!.input;
const run = (i: Input) => {
  const trace = simulate(i);
  const s = trace.at(-1)!.state;
  return { trace, s, m: metrics(s, i) };
};

describe('implicit threading', () => {
  it('fork-join: the shared queue is FIFO by readiness, not by task number', () => {
    // Leaves [2,3) and [3,4) wait from t = 0; the combine +[0,2) only becomes ready at t = 1.
    const base = preset(PRESETS.find((p) => p.input.mode === 'forkJoin')!.id);
    const { m } = run({ ...base, n: 4, threshold: 1, workers: 2 });
    expect(m.time).toBe(4);
  });

  it('pool: requests every 2 ticks with 3 ticks of service never wait on 2 workers', () => {
    const { s, m } = run(preset('pool-steady'));
    expect(m.time).toBe(21);
    expect(m.avgWait).toBe(0);
    expect(m.maxQueue).toBe(0);
    expect(m.utilPct).toBe(Math.round((30 / 42) * 100));
    expect(s.finished).toBe(true);
  });
  it('pool: a burst queues up and the wait is the queue delay', () => {
    const { m } = run(preset('pool-burst'));
    expect(m.time).toBe(12);
    expect(m.maxQueue).toBe(6);
    expect(m.avgWait).toBe(4.5);
    expect(m.avgResponse).toBe(7.5);
    expect(m.utilPct).toBe(100);
  });
  it('thread per request: no queue, but every request pays the creation cost', () => {
    const { m } = run(preset('per-request'));
    expect(m.threads).toBe(6);
    expect(m.overhead).toBe(12);
    expect(m.avgWait).toBe(0);
    expect(m.avgResponse).toBe(5); // 2 ticks to create + 3 to serve
    expect(m.time).toBe(10);
  });
  it('parallel for: dynamic beats static when iteration costs grow', () => {
    const st = run(preset('for-static')).m;
    const dy = run(preset('for-dynamic')).m;
    expect(st.time).toBe(27); // blocks of 4 iterations: 6, 16 and 27 ticks of work
    expect(dy.time).toBe(20);
    expect(dy.time).toBeLessThan(st.time);
    expect(dy.speedup).toBeCloseTo(49 / 20, 10);
  });
  it('parallel for: static blocks stay on their own worker', () => {
    const i = preset('for-static');
    const { s } = run(i);
    buildTasks(i).forEach((t) => expect(s.tasks[t.id]!.worker).toBe(t.owner));
  });
  it('fork-join: 4 leaves in parallel, then two combines, then the root', () => {
    const i = preset('fork-join');
    const { m } = run(i);
    expect(buildTasks(i)).toHaveLength(7);
    expect(m.time).toBe(6);
    expect(m.speedup).toBeCloseTo(16 / 6, 10); // the 3 combine ticks are not sequential work
    expect(run({ ...i, workers: 1 }).m.time).toBe(19);
  });
  it('fork-join: a combine step never starts before both halves finish', () => {
    const i = preset('fork-join');
    const { s } = run(i);
    for (const t of buildTasks(i))
      for (const d of t.deps)
        expect(s.tasks[t.id]!.start!).toBeGreaterThanOrEqual(s.tasks[d]!.finish!);
  });
  it('invariants: one task per worker, time only moves forward, every task runs exactly its cost', () => {
    for (const p of PRESETS) {
      const trace = simulate(p.input);
      const tasks = buildTasks(p.input);
      let prev = -1;
      for (const st of trace) {
        expect(st.state.time).toBeGreaterThanOrEqual(prev);
        prev = st.state.time;
        const ids = st.state.workers.filter((x) => x !== null);
        expect(new Set(ids).size).toBe(ids.length);
      }
      const end = trace.at(-1)!.state;
      for (const t of tasks) {
        const v = end.tasks[t.id]!;
        expect(v.status).toBe('done');
        expect(v.finish! - v.start!).toBe(t.setup + t.cost);
      }
    }
  });
  it('worst-case UI limits finish without throwing or truncating', () => {
    for (const mode of MODES) {
      const i: Input = {
        mode,
        workers: 1,
        n: N_RANGE[mode][1],
        gap: 0,
        cost: LIMITS.cost[1],
        create: LIMITS.create[1],
        pattern: 'random',
        schedule: 'dynamic',
        chunk: 1,
        threshold: 1,
      };
      const { s } = run(i);
      expect(s.truncated).toBe(false);
      expect(s.time).toBeLessThanOrEqual(LIMITS.maxTicks);
    }
  });
  it('garbage input is clamped', () => {
    const i = normalize({
      mode: 'x' as never,
      workers: NaN,
      n: 1e9,
      gap: -4,
      cost: 0,
      create: 99,
      pattern: 'q' as never,
      schedule: 'z' as never,
      chunk: 0,
      threshold: 1e9,
    });
    expect(i.n).toBe(N_RANGE.pool[1]);
    expect(i.workers).toBe(1);
    expect(i.threshold).toBeLessThanOrEqual(i.n);
    expect(simulate({ ...i }).length).toBeGreaterThan(1);
  });
  it('compare: pool sizes and thread-per-request rows are produced, bigger pools are never slower', () => {
    const rows = compare(preset('pool-burst'));
    const pools = rows.filter((r) => r.key === 'cmp.pool').map((r) => r.m.time);
    for (let k = 1; k < pools.length; k++) expect(pools[k]!).toBeLessThanOrEqual(pools[k - 1]!);
    expect(rows.some((r) => r.key === 'cmp.perRequest')).toBe(true);
    expect(compare(preset('for-static')).length).toBeGreaterThan(1);
    expect(compare(preset('fork-join')).length).toBeGreaterThan(1);
  });
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.input)) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const mk of step.marks ?? [])
          expect(codeFor(p.input).marks[mk], `${p.id}:${mk}`).toBeDefined();
      }
  });
  it('narration agrees in number with how many tasks start, arrive or wait', () => {
    const ids = (st: { narration: { params?: Record<string, unknown> } }) =>
      [st.narration.params?.ids ?? []].flat().length;
    for (const p of PRESETS)
      for (const mode of MODES)
        for (const create of [0, 1, 3])
          for (const st of simulate({ ...p.input, mode, create })) {
            const k = st.narration.key;
            if (k === 'tick.startOne' || k === 'tick.startThreadOne' || k === 'tick.arrive')
              expect(ids(st), `${p.id}/${mode}: ${k}`).toBe(1);
            if (k === 'tick.start' || k === 'tick.startThread' || k === 'tick.arriveMany')
              expect(ids(st), `${p.id}/${mode}: ${k}`).toBeGreaterThan(1);
            if (k === 'tick.wait') expect(st.narration.params?.q, k).not.toBe(1);
            if (k === 'tick.waitOne') expect(st.narration.params?.q, k).toBe(1);
          }
    for (const v of Object.values(strings.en)) expect(v).not.toMatch(/\(s\)|\{create\} ticks/);
  });
  it('fork-join without any split highlights the base-case return, not return left + right', () => {
    const base = preset('fork-join');
    const tr = simulate({ ...base, mode: 'forkJoin', threshold: base.n });
    const marks = tr.flatMap((st) => st.marks ?? []);
    expect(marks).toContain('leaf-done');
    expect(marks).not.toContain('done');
    expect(codeFor({ mode: 'forkJoin', schedule: base.schedule }).marks['leaf-done']).toBeDefined();
    // with a split the root combine is still the last thing to finish
    expect(simulate(base).at(-1)!.marks).toEqual(['done']);
  });
  it('fork-join lights return s; for finished leaves and return left + right for finished joins', () => {
    const tr = simulate(preset('fork-join'));
    for (const st of tr.filter((x) => !x.state.finished)) {
      const m = st.marks ?? [];
      const done = [st.narration.params?.done ?? []].flat().map(String);
      const finished = st.narration.key.startsWith('tick.finish')
        ? [st.narration.params?.ids ?? []].flat().map(String)
        : done;
      if (!finished.length) continue;
      const leaf = finished.some((x) => !x.startsWith('+'));
      const join = finished.some((x) => x.startsWith('+'));
      expect(m.includes('leaf-done'), `${st.state.time} ${finished}`).toBe(leaf);
      if (join) expect(m).toContain('done');
      expect(m.includes('run') && !st.narration.key.startsWith('tick.start')).toBe(false);
    }
    const free = simulate({ ...preset('per-request'), create: 0 });
    expect(free.map((s) => s.narration.key).some((k) => k.startsWith('tick.startThreadFree'))).toBe(
      true,
    );
    for (const s of free) expect(s.narration.key).not.toMatch(/^tick\.startThread(One)?$/);
  });

  it('names tasks that finish in the tick another one starts (M-threads-02)', () => {
    const trace = simulate(preset('pool-steady'));
    let finishedNamed = 0;
    for (let i = 1; i < trace.length; i++) {
      const prev = trace[i - 1]!.state.tasks;
      const now = trace[i]!.state.tasks;
      const newlyDone = now.filter((t, j) => t.status === 'done' && prev[j]!.status !== 'done');
      if (newlyDone.length === 0) continue;
      const { key, params = {} } = trace[i]!.narration;
      const named = [(key.startsWith('tick.finish') ? params.ids : params.done) ?? []].flat();
      expect(named.length).toBe(newlyDone.length);
      finishedNamed += newlyDone.length;
    }
    expect(finishedNamed).toBeGreaterThan(1);
  });

  it('a tick that starts several join steps narrates them in the plural (L-threads-06)', () => {
    const joins = simulate(preset('fork-join')).filter((s) => s.narration.key === 'tick.startJoin');
    const counts = joins.map((s) => s.narration.params?.n);
    expect(counts).toContain(1);
    expect(counts.some((n) => Number(n) > 1)).toBe(true);
    for (const s of joins) {
      const text = translate(strings.en, s.narration.key, s.narration.params);
      expect(text).toMatch(
        s.narration.params?.n === 1 ? /the join step \+/ : /the \d+ join steps \+/,
      );
    }
  });
  it('Fix6: a slower fork-join threshold never shows a higher speedup', () => {
    const i = preset('fork-join');
    const rows = [1, 2, 4, 8, 16].map((threshold) => run({ ...i, threshold }).m);
    for (const a of rows)
      for (const b of rows) if (a.time > b.time) expect(a.speedup).toBeLessThan(b.speedup);
    expect(rows[0]!.speedup).toBeCloseTo(16 / 9, 10);
  });
});

describe('Fix16: the queue shown and the words for threads', () => {
  // every preset under every mode, and a few corners of the input grid
  const inputs = (): [string, Input][] => {
    const out: [string, Input][] = [];
    for (const p of PRESETS)
      for (const mode of MODES) out.push([`${p.id}×${mode}`, { ...p.input, mode }]);
    for (const mode of MODES)
      for (const workers of [1, 3, 8])
        for (const gap of [0, 1, 6])
          for (const create of [0, 4])
            out.push([
              `${mode} w${workers} g${gap} c${create}`,
              { ...preset('pool-steady'), mode, workers, gap, create, n: 12, cost: 1 },
            ]);
    return out;
  };

  it('M-U05-04: a queued task has no idle worker that could take it, and Longest queue is the longest shown', () => {
    for (const [name, i] of inputs()) {
      const input = normalize(i);
      const tasks = buildTasks(input);
      const trace = simulate(input);
      for (const [k, s] of trace.entries()) {
        // ready tasks left out of the queue are the ones idle workers take at this moment
        const taken = s.state.tasks.filter(
          (x, id) => x.status === 'ready' && !s.state.queue.includes(id),
        ).length;
        const idle = s.state.workers.filter((w) => w === null).length;
        for (const id of s.state.queue) {
          const owner = tasks[id]!.owner;
          const at = `${name} #${k} ${tasks[id]!.label}`;
          // a task of its own: its worker is busy; a task for anyone: every idle worker took one
          if (owner !== null) expect(s.state.workers[owner], at).not.toBeNull();
          else expect(taken, at).toBe(idle);
        }
      }
      const longest = Math.max(...trace.map((s) => s.state.queue.length));
      expect(trace.at(-1)!.state.maxQueue, name).toBe(longest);
      if (input.mode === 'perRequest') expect(longest, name).toBe(0);
    }
    // the fork-join example: idle workers take the leaves and joins as they become ready
    const fj = simulate(preset('fork-join'));
    expect(fj.every((s) => s.state.queue.length === 0)).toBe(true);
    // the burst still queues six requests behind two busy workers
    expect(run(preset('pool-burst')).m.maxQueue).toBe(6);
  });

  it('L-U05-V-01, S-U05-01: a thread per request is not called a worker; one task is singular', () => {
    for (const [name, i] of inputs())
      for (const s of simulate(i)) {
        const en = translate(strings.en, s.narration.key, s.narration.params);
        if (i.mode === 'perRequest') expect(en, name).not.toMatch(/\bworkers?\b/);
        const ids = s.narration.params?.ids;
        // (a join step combines “their results”: the two halves', see pluralHedge PLURAL_OK)
        if (Array.isArray(ids) && ids.length === 1 && s.narration.key !== 'tick.startJoin')
          expect(en, `${name} ${s.narration.key}`).not.toMatch(/\b(workers|their|they)\b/);
      }
    const gap = simulate({ ...preset('per-request'), gap: 6, cost: 1, create: 0 });
    expect(gap.map((s) => s.narration.key)).toContain('tick.idleThreads');
  });

  it('L-U05-06: thread per request counts the threads created so far', () => {
    const i = preset('per-request');
    const trace = simulate(i);
    expect(metrics(trace[1]!.state, i).created).toBe(1);
    expect(metrics(trace.at(-1)!.state, i).created).toBe(6);
    expect(strings.en['m.ticks.one']).toBe('{n} tick');
  });
});

describe('a task counted as waiting that a freed worker takes is named (visual review, Fix16)', () => {
  const Q_KEYS = new Set(['tick.start', 'tick.startOne', 'tick.startLeaf', 'tick.startLeafOne']);
  const runs = PRESETS.flatMap((p) =>
    MODES.map((mode) => ({ id: `${p.id}/${mode}`, input: { ...p.input, mode } })),
  );

  it('every waiting task the sentence counts is still queued or named as taken next', () => {
    let named = 0;
    for (const r of runs) {
      for (const s of simulate(r.input)) {
        const params = s.narration.params as { q?: number; next?: readonly string[] } | undefined;
        if (!Q_KEYS.has(s.narration.key) || params?.q === undefined) continue;
        if (params.next) named++;
        expect(
          params.q - (params.next?.length ?? 0),
          `${r.id} t=${s.state.time}`,
        ).toBeLessThanOrEqual(s.state.queue.length);
      }
    }
    // the case from the visual review (fork-join on another preset's data) does occur
    expect(named).toBeGreaterThan(0);
  });

  it('the hand-off sentence has both forms in both locales', () => {
    for (const loc of ['en', 'zh-TW'] as const) {
      expect(translate(strings[loc], 'tick.alsoNext', { ids: ['[0,5)'], t: 4 })).toContain('[0,5)');
      expect(translate(strings[loc], 'tick.alsoNextMany', { ids: ['a', 'b'], t: 4 })).toContain(
        't = 4',
      );
    }
  });
});
