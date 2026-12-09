import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import {
  buildSegments,
  comparePolicies,
  LIMITS,
  metricsOf,
  nextProcessId,
  usedProcessIds,
  POLICIES,
  simulate,
  type Action,
  type MemInput,
  type Policy,
} from './engine';
import { codeFor } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

/** First preset: holes 200, 600, 350, 250, 700 KB; requests 349, 515, 155, 429. */
const HOLES: MemInput['layout'] = [
  { size: 200, owner: null },
  { size: 50, owner: 'X1' },
  { size: 600, owner: null },
  { size: 50, owner: 'X2' },
  { size: 350, owner: null },
  { size: 50, owner: 'X3' },
  { size: 250, owner: null },
  { size: 50, owner: 'X4' },
  { size: 700, owner: null },
];
const REQUESTS: Action[] = [
  { kind: 'alloc', id: 'P1', size: 349 },
  { kind: 'alloc', id: 'P2', size: 515 },
  { kind: 'alloc', id: 'P3', size: 155 },
  { kind: 'alloc', id: 'P4', size: 429 },
];

const run = (policy: Policy, actions: Action[] = REQUESTS, over: Partial<MemInput> = {}) =>
  simulate({ policy, granularity: 1, layout: HOLES, actions, ...over });
const placed = (policy: Policy) =>
  Object.fromEntries(
    run(policy)
      .at(-1)!
      .state.segments.filter((s) => s.owner?.startsWith('P'))
      .map((s) => [s.owner, s.start]),
  );

describe('contiguous-allocation engine', () => {
  it('first preset: first fit and worst fit cannot place 429, best fit places everything', () => {
    const c = Object.fromEntries(
      comparePolicies({ policy: 'first', granularity: 1, layout: HOLES, actions: REQUESTS }).map(
        (r) => [r.policy, r.failures],
      ),
    );
    expect(c).toMatchObject({ first: 1, worst: 1, best: 0 });
    // hole starts: 0(200),250(600),900(350),1300(250),1600(700)
    expect(placed('first')).toMatchObject({ P1: 250, P2: 1600, P3: 0 }); // 349 → 600, 515 → 700, 155 → 200
    expect(placed('best')).toMatchObject({ P1: 900, P2: 250, P3: 0, P4: 1600 });
    expect(placed('worst')).toMatchObject({ P1: 1600, P2: 250, P3: 1949 }); // 155 → the 351 KB rest of the 700-hole
  });

  it('Fix14 L-contiguous-allocation-01: next fit fails 429 too, and the prose says so', () => {
    const c = Object.fromEntries(
      comparePolicies({ policy: 'first', granularity: 1, layout: HOLES, actions: REQUESTS }).map(
        (r) => [r.policy, r.failures],
      ),
    );
    expect(c).toEqual({ first: 1, next: 1, best: 0, worst: 1 });
    expect(contentEn).toContain(
      'first, next and worst fit cannot place the last request; only best fit',
    );
    expect(contentZh).toContain(
      'first fit、next fit 與 worst fit 都放不下最後一個請求，只有 best fit',
    );
  });

  it('the first preset is exactly this example (our own numbers, not a textbook exercise)', () => {
    const first = PRESETS.find((p) => p.id === 'five-holes')!.input;
    expect(first.layout).toEqual(HOLES);
    expect(first.actions).toEqual(REQUESTS);
  });

  it('keeps addresses contiguous and the total constant', () => {
    for (const p of POLICIES) {
      for (const g of LIMITS.granularities) {
        const t = simulate({ policy: p, granularity: g, layout: HOLES, actions: REQUESTS });
        for (const s of t) {
          let at = 0;
          for (const seg of s.state.segments) {
            expect(seg.start).toBe(at);
            expect(seg.size).toBeGreaterThan(0);
            at += seg.size;
          }
          expect(at).toBe(s.state.total);
        }
      }
    }
  });

  it('free coalesces neighboring holes; no two holes are ever adjacent', () => {
    const t = simulate({
      policy: 'first',
      granularity: 1,
      layout: [{ size: 100, owner: null }],
      actions: [
        { kind: 'alloc', id: 'P1', size: 30 },
        { kind: 'alloc', id: 'P2', size: 30 },
        { kind: 'alloc', id: 'P3', size: 30 },
        { kind: 'free', id: 'P1' },
        { kind: 'free', id: 'P3' },
        { kind: 'free', id: 'P2' },
      ],
    });
    for (const s of t) {
      s.state.segments.forEach((seg, i) => {
        if (i > 0)
          expect(seg.owner === null && s.state.segments[i - 1]!.owner === null).toBe(false);
      });
    }
    expect(t.at(-1)!.state.segments).toHaveLength(1);
    expect(t.at(-1)!.state.segments[0]!.size).toBe(100);
  });

  it('external fragmentation: enough free memory in total, but no hole is large enough → compaction fixes it', () => {
    const base: Action[] = [
      { kind: 'alloc', id: 'P1', size: 25 },
      { kind: 'alloc', id: 'P2', size: 25 },
      { kind: 'alloc', id: 'P3', size: 25 },
      { kind: 'alloc', id: 'P4', size: 25 },
      { kind: 'free', id: 'P1' },
      { kind: 'free', id: 'P3' },
    ];
    const layout = [{ size: 100, owner: null }];
    const t = simulate({
      policy: 'first',
      granularity: 1,
      layout,
      actions: [...base, { kind: 'alloc', id: 'P5', size: 40 }],
    });
    const last = t.at(-1)!;
    expect(last.state.failed).toBe('fragmented');
    expect(last.narration.key).toBe('n.failFragmented');
    const fixed = simulate({
      policy: 'first',
      granularity: 1,
      layout,
      actions: [...base, { kind: 'compact' }, { kind: 'alloc', id: 'P5', size: 40 }],
    });
    expect(fixed.at(-1)!.state.failed).toBe('none');
    expect(fixed.at(-1)!.state.segments.find((s) => s.owner === 'P5')!.start).toBe(50);
  });

  it('granularity rounds requests up and reports internal fragmentation', () => {
    const t = simulate({
      policy: 'first',
      granularity: 8,
      layout: [{ size: 64, owner: null }],
      actions: [{ kind: 'alloc', id: 'P1', size: 10 }],
    });
    const seg = t.at(-1)!.state.segments[0]!;
    expect(seg.size).toBe(16);
    expect(metricsOf(t.at(-1)!.state).internalFragmentation).toBe(6);
  });

  it('next fit continues after the previous allocation and wraps around', () => {
    const layout = [{ size: 100, owner: null }];
    const t = simulate({
      policy: 'next',
      granularity: 1,
      layout,
      actions: [
        { kind: 'alloc', id: 'P1', size: 20 },
        { kind: 'alloc', id: 'P2', size: 20 },
        { kind: 'free', id: 'P1' },
        { kind: 'alloc', id: 'P3', size: 10 }, // first fit would reuse address 0
      ],
    });
    expect(t.at(-1)!.state.segments.find((s) => s.owner === 'P3')!.start).toBe(40);
    const wrap = simulate({
      policy: 'next',
      granularity: 1,
      layout,
      actions: [
        { kind: 'alloc', id: 'P1', size: 20 },
        { kind: 'alloc', id: 'P2', size: 70 },
        { kind: 'free', id: 'P1' },
        { kind: 'alloc', id: 'P3', size: 15 }, // only hole after the pointer is 10 wide → wraps to 0
      ],
    });
    expect(wrap.at(-1)!.state.segments.find((s) => s.owner === 'P3')!.start).toBe(0);
  });

  it('rejects duplicates and unknown frees without changing memory; never throws', () => {
    const t = simulate({
      policy: 'best',
      granularity: 4,
      layout: [{ size: 50, owner: null }],
      actions: [
        { kind: 'alloc', id: 'P1', size: 10 },
        { kind: 'alloc', id: 'P1', size: 10 },
        { kind: 'free', id: 'P9' },
        { kind: 'alloc', id: 'P2', size: NaN },
        { kind: 'alloc', id: 'P3', size: 1e9 },
      ],
    });
    expect(t.map((s) => s.narration.key)).toEqual([
      'n.init',
      'n.allocBest',
      'n.dup',
      'n.noFree',
      'n.allocBest',
      'n.failFull',
    ]);
    expect(buildSegments([])).toHaveLength(1);
    expect(() =>
      simulate({ policy: 'x' as Policy, granularity: 3, layout: [], actions: [] }),
    ).not.toThrow();
    const many = Array.from({ length: 200 }, (_, i): Action => ({
      kind: 'alloc',
      id: `P${i}`,
      size: 5,
    }));
    expect(
      simulate({ policy: 'first', granularity: 1, layout: HOLES, actions: many }),
    ).toHaveLength(LIMITS.maxActions + 1);
  });

  it('suggests the next free process id', () => {
    const s = simulate({ policy: 'first', granularity: 1, layout: HOLES, actions: REQUESTS }).at(
      -1,
    )!.state;
    expect(nextProcessId(s)).toBe('P4'); // P4's request failed, so its id is unused
  });

  // S-memory-basics-02: a new process used to get the name of one that had been freed
  it('does not reuse the name of a freed process', () => {
    const t = simulate({
      policy: 'first',
      granularity: 1,
      layout: [{ size: 100, owner: null }],
      actions: [
        { kind: 'alloc', id: 'P1', size: 10 },
        { kind: 'alloc', id: 'P2', size: 10 },
        { kind: 'free', id: 'P1' },
      ],
    });
    const end = t.at(-1)!.state;
    expect(nextProcessId(end)).toBe('P1');
    expect(nextProcessId(end, usedProcessIds(t.map((s) => s.state)))).toBe('P3');
    expect(usedProcessIds(t.map((s) => s.state))).toEqual(['P1', 'P2']);
  });

  it('every preset emits valid string keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      const code = codeFor();
      for (const pol of POLICIES) {
        for (const step of simulate({ ...p.input, policy: pol })) {
          expect(keys.has(step.narration.key), step.narration.key).toBe(true);
          for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
        }
      }
    }
  });
  it('refused requests and a compaction that moves nothing change nothing and highlight nothing', () => {
    const blank = PRESETS.find((p) => p.id === 'blank')!.input;
    const run = (actions: Action[]) => simulate({ ...blank, actions }).at(-1)!;
    const dup = run([
      { kind: 'alloc', id: 'P1', size: 10 },
      { kind: 'alloc', id: 'P1', size: 10 },
    ]);
    expect(dup.narration.key).toBe('n.dup');
    expect(dup.marks).toEqual([]);
    const noFree = run([{ kind: 'free', id: 'P9' }]);
    expect(noFree.narration.key).toBe('n.noFree');
    expect(noFree.marks).toEqual([]);
    for (const actions of [
      [{ kind: 'compact' }],
      [{ kind: 'alloc', id: 'P1', size: 10 }, { kind: 'compact' }],
    ] as Action[][]) {
      const tr = simulate({ ...blank, actions });
      const last = tr.at(-1)!;
      expect(last.narration.key).toMatch(/^n\.compact(Empty|None)$/);
      expect(last.marks).toEqual([]);
      expect(last.state.touched).toBeNull();
      expect(last.state.segments).toEqual(tr.at(-2)!.state.segments);
    }
  });
});

describe('contiguous-allocation lesson text', () => {
  it('the Try-this box names the five-holes preset by the start of its real label', () => {
    // Regression: the text once pointed at a non-existent "Holes of 100, 500, …" preset.
    const label = PRESETS.find((p) => p.id === 'five-holes')!.label;
    const en = /Load \*([^*]+)…\*/.exec(contentEn)?.[1] ?? '';
    const zh = /載入「([^」]+)…」/.exec(contentZh)?.[1] ?? '';
    expect(en).not.toBe('');
    expect(label.en.startsWith(en)).toBe(true);
    expect(label['zh-TW'].startsWith(zh)).toBe(true);
  });

  // M-memory-basics-01 (decision D4): next fit resumes in the hole that contains the pointer
  it('next fit starts in the hole that contains the pointer, and names where it searched from', () => {
    const t = simulate({
      policy: 'next',
      granularity: 1,
      layout: [{ size: 256, owner: null }],
      actions: [
        { kind: 'alloc', id: 'P1', size: 10 },
        { kind: 'alloc', id: 'P2', size: 10 },
        { kind: 'alloc', id: 'P3', size: 10 },
        { kind: 'free', id: 'P1' },
        { kind: 'free', id: 'P3' }, // merges into 236 KB @ 20, which contains the pointer 30
        { kind: 'alloc', id: 'P4', size: 10 },
      ],
    });
    expect(t[5]!.narration.key).toBe('n.freeMergeOne');
    const last = t.at(-1)!;
    expect(last.state.segments.find((s) => s.owner === 'P4')!.start).toBe(20);
    // Fix16 L-U13-01: the pointer (30) lies inside the chosen hole (20): say the search starts there
    expect(last.narration).toMatchObject({
      key: 'n.allocNextInside',
      params: { from: 30, at: 20 },
    });
    const wrap = simulate({
      policy: 'next',
      granularity: 1,
      layout: [{ size: 100, owner: null }],
      actions: [
        { kind: 'alloc', id: 'P1', size: 20 },
        { kind: 'alloc', id: 'P2', size: 70 },
        { kind: 'free', id: 'P1' },
        { kind: 'alloc', id: 'P3', size: 15 },
      ],
    });
    expect(wrap.at(-1)!.narration).toMatchObject({ key: 'n.allocNextWrap', params: { from: 90 } });
  });

  // Fix16 L-U13-02: engine and code panel are one rule
  it('the code resets the rover only after a compaction that moved something, and caps the rounding', () => {
    const src = codeFor().code;
    expect(src).toMatch(/if \(moved\) rover = 0;/);
    expect(src).toMatch(/min\(round_up\(size, GRANULARITY\), MEMORY_SIZE\)/);
    const t = simulate({
      policy: 'next',
      granularity: 1,
      layout: HOLES,
      actions: [{ kind: 'alloc', id: 'P1', size: 10 }, { kind: 'compact' }, { kind: 'compact' }],
    });
    const [moved, noop] = [t.at(-2)!, t.at(-1)!];
    expect(moved.narration.key).toBe('n.compact');
    expect(moved.state.pointer).toBe(0);
    expect(noop.narration.key).not.toBe('n.compact');
    expect(noop.marks).toEqual([]);
  });

  // L-memory-basics-04: freeing next to one hole said “merges with its neighbors”
  it('a free that touches holes on both sides says neighbors, one side says the neighboring hole', () => {
    const t = simulate({
      policy: 'first',
      granularity: 1,
      layout: [{ size: 100, owner: null }],
      actions: [
        { kind: 'alloc', id: 'P1', size: 10 },
        { kind: 'alloc', id: 'P2', size: 10 },
        { kind: 'alloc', id: 'P3', size: 10 },
        { kind: 'free', id: 'P1' }, // no hole on its left, P2 on its right: a new hole
        { kind: 'free', id: 'P3' }, // the big hole on its right
        { kind: 'free', id: 'P2' }, // holes on both sides
      ],
    });
    expect(t.slice(4).map((s) => s.narration.key)).toEqual([
      'n.free',
      'n.freeMergeOne',
      'n.freeMerge',
    ]);
  });

  // S-memory-basics-01: the allocation narration now says why the policy chose that hole
  it('each policy says why it chose its hole', () => {
    // holes of 30 KB at 0, 10 KB at 40 and 20 KB at 60 (P1, P2 hold 10 KB each)
    const layout = [
      { size: 30, owner: null },
      { size: 10, owner: 'P1' },
      { size: 10, owner: null },
      { size: 10, owner: 'P2' },
      { size: 20, owner: null },
    ];
    const first = (policy: Policy, size: number) =>
      simulate({ policy, granularity: 1, layout, actions: [{ kind: 'alloc', id: 'P3', size }] })[1]!
        .narration;
    expect(first('first', 8)).toMatchObject({ key: 'n.allocFirst', params: { at: 0 } });
    expect(first('best', 8)).toMatchObject({ key: 'n.allocBest', params: { at: 40, n: 3 } });
    expect(first('worst', 8)).toMatchObject({ key: 'n.allocWorst', params: { at: 0, n: 3 } });
    expect(first('best', 10)).toMatchObject({ key: 'n.allocBestExact', params: { at: 40 } });
    expect(first('best', 25)).toMatchObject({ key: 'n.allocBest', params: { at: 0, n: 1 } });
    // with one candidate the English text uses its singular form
    expect(strings.en['n.allocBest.one']).toContain('the only hole');
  });
});
