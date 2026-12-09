import { describe, expect, it } from 'vitest';
import { unusedMarks } from '@/lessons/_testMarks';
import conventionsEn from './conventions.en.mdx?raw';
import conventionsZh from './conventions.zh-TW.mdx?raw';
import { CODE, FILE, loopCode } from './code';
import { INIT, LIMITS, SCENARIOS, countZombies, loopProcessCount, simulate } from './engine';
import { PRESETS } from './presets';
import { layoutTree } from './layout';
import { strings } from './strings';

const end = (s: Parameters<typeof simulate>[0], n = 2) => simulate(s, n).at(-1)!.state;

describe('process lifecycle', () => {
  it('fork + exec + wait ends with the parent printing the status the code highlights', () => {
    const t = simulate('execwait', 2);
    const print = t.find((x) => x.narration.params?.text === 'child exited with 0')!;
    expect(print.marks).toEqual(['end']);
    expect(end('execwait').output.at(-1)).toBe('100: child exited with 0');
  });

  it('the tree groups siblings under their parent, so no edges cross', () => {
    for (let n = 0; n <= LIMITS.maxLoop; n++) {
      const { nodes } = layoutTree(simulate('loop', n).at(-1)!.state.procs);
      const x = new Map(nodes.map((nd) => [nd.p.pid, nd.x]));
      const rows = new Map<number, typeof nodes>();
      for (const nd of nodes) rows.set(nd.y, [...(rows.get(nd.y) ?? []), nd]);
      for (const row of rows.values()) {
        const sorted = [...row].sort((a, b) => a.x - b.x);
        const parentX = sorted.map((nd) => x.get(nd.p.ppid) ?? -1);
        expect(parentX, `n=${n}`).toEqual([...parentX].sort((a, b) => a - b));
      }
    }
  });

  it('n forks in a loop create 2^n processes (2^n − 1 new ones) and 2^n lines of output', () => {
    for (let n = 0; n <= LIMITS.maxLoop; n++) {
      const s = end('loop', n);
      expect(s.procs.length - 1, `n=${n}`).toBe(2 ** n);
      expect(s.forks).toBe(2 ** n - 1);
      expect(s.output).toHaveLength(2 ** n);
      expect(loopProcessCount(n)).toBe(2 ** n);
    }
  });
  it('every process in the tree has an existing parent and no cycles', () => {
    for (const sc of SCENARIOS)
      for (const step of simulate(sc, 3)) {
        const pids = new Set(step.state.procs.map((p) => p.pid));
        for (const p of step.state.procs) {
          if (p.pid === INIT) continue;
          expect(pids.has(p.ppid), `${sc}: parent of ${p.pid}`).toBe(true);
          let cur = p;
          for (let i = 0; i < 100 && cur.pid !== INIT; i++)
            cur = step.state.procs.find((x) => x.pid === cur.ppid)!;
          expect(cur.pid).toBe(INIT);
        }
      }
  });
  it('fork + exec + wait: the child keeps its PID across exec, the parent blocks and is woken, no zombie is left', () => {
    const t = simulate('execwait');
    const exec = t.find((s) => s.narration.key === 'op.exec')!.state;
    expect(exec.procs.find((p) => p.pid === 101)!.prog).toBe('ls');
    expect(t.some((s) => s.state.procs.find((p) => p.pid === 100)?.state === 'waiting')).toBe(true);
    const e = t.at(-1)!.state;
    expect(e.procs.map((p) => p.pid)).toEqual([1, 100]);
    expect(countZombies(e)).toBe(0);
    expect(e.procs.find((p) => p.pid === 100)!.state).toBe('running');
  });
  it('a child that exits before the parent waits is a zombie until wait() reaps it, and the status is returned', () => {
    const t = simulate('zombie');
    const z = t.find((s) => s.narration.key === 'op.exitZombie')!.state;
    expect(countZombies(z)).toBe(1);
    expect(z.procs.find((p) => p.state === 'zombie')!.status).toBe(7);
    const reap = t.find((s) => s.narration.key === 'op.waitReap')!;
    expect(reap.narration.params!.status).toBe(7);
    expect(countZombies(reap.state)).toBe(0);
  });
  it('orphans are adopted by init, and init reaps them when they exit', () => {
    const t = simulate('orphan');
    const adopt = t.find((s) => s.narration.key === 'op.exitInitOrphans')!.state;
    expect(adopt.procs.find((p) => p.pid === 101)!.ppid).toBe(INIT);
    expect(adopt.procs.some((p) => p.pid === 100)).toBe(false);
    expect(countZombies(t.at(-1)!.state)).toBe(0);
    expect(t.at(-1)!.state.procs.map((p) => p.pid)).toEqual([1]);
  });
  it('bad loop counts are clamped and never throw', () => {
    for (const n of [-3, NaN, 99]) expect(simulate('loop', n).length).toBeLessThan(120);
  });
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.id, 2)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(CODE[p.id].marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('every code mark is highlighted by some step (no dead or orphaned //@ tags)', () => {
    for (const sc of SCENARIOS) {
      const listing = sc === 'loop' ? loopCode(2) : CODE[sc];
      expect(unusedMarks(listing, [simulate(sc)]), sc).toEqual([]);
    }
  });
});

describe('Fix8: the fork loop ends before wait() and exit', () => {
  it('the last step marks the wait() loop and says the processes are still shown', () => {
    for (const n of [0, 1, 2, 3]) {
      const last = simulate('loop', n).at(-1)!;
      expect(last.narration.key, `${n}`).toBe('step.endLoop');
      const c = loopCode(n);
      expect(c.code.split('\n')[c.marks.end![0]! - 1]).toContain('wait(NULL)');
    }
    expect(simulate('execwait').at(-1)!.narration.key).toBe('step.end');
  });
});

describe('process-lifecycle Fix16', () => {
  it('L-U03-05 (D4 b): programs are named as the Code tab compiles them; execwait keeps "shell"', () => {
    const name = (sc: (typeof SCENARIOS)[number]) =>
      simulate(sc, 2)[0]!.state.procs.find((p) => p.pid === 100)!.prog;
    expect(name('loop')).toBe('forkloop');
    expect(name('zombie')).toBe('zombie');
    expect(name('orphan')).toBe('orphan');
    expect(name('execwait')).toBe('shell');
    // code.ts compiles each file to its own name (`-o forkloop forkloop.c`)
    for (const sc of ['loop', 'zombie', 'orphan'] as const)
      expect(`${name(sc)}.c`, sc).toBe(FILE[sc]);
    expect(FILE.execwait).toBe('minishell.c');
    for (const sc of SCENARIOS)
      for (const st of simulate(sc, 2))
        expect(
          st.state.procs.some((p) => p.prog === 'a.out'),
          sc,
        ).toBe(false);
  });
  it('L-U03-06: when only init is left, the summary does not ask to look at PIDs and parents', () => {
    const last = simulate('orphan', 2).at(-1)!;
    expect(last.state.procs).toHaveLength(1);
    expect(last.narration.key).toBe('step.end.none');
    for (const sc of SCENARIOS)
      for (let n = 0; n <= 4; n++) {
        const l = simulate(sc, n).at(-1)!;
        if (l.narration.key === 'step.end') expect(l.state.procs.length, sc).toBeGreaterThan(1);
      }
  });
  it('L-U03-V-01: 100 is reaped by the shell that started it, as the conventions say', () => {
    const t = simulate('orphan', 2);
    const st = t.find((s) => s.narration.key === 'op.exitInitOrphans')!;
    expect(st.narration.params).toMatchObject({ p: 100 });
    expect(strings.en['op.exitInitOrphans']).toContain('the shell that started it (not drawn)');
    expect(strings.en['op.exitInitOrphans']).not.toContain('reaped by init');
    expect(strings['zh-TW']['op.exitInitOrphans']).toContain('由啟動它的 shell（圖中未畫出）回收');
    expect(conventionsEn).toContain('really its parent is the shell that ran it');
    expect(conventionsZh).toContain('實際上它的父行程是執行它的 shell');
    // the adopted orphan 101 is reaped by init
    const adopted = t.find((s) => s.narration.key === 'op.exitInit');
    expect(adopted?.narration.params).toMatchObject({ p: 101 });
  });
});
