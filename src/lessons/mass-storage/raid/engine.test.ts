import { describe, expect, it } from 'vitest';
import { unusedMarks } from '@/lessons/_testMarks';
import { code } from './code';
import {
  DISK_RANGE,
  LEVELS,
  MAX_OPS,
  STRIPES,
  capacity,
  dataCols,
  faultTolerance,
  formatOps,
  layout,
  normalize,
  parityOf,
  parseOps,
  simulate,
  smallWriteIos,
  totalBlocks,
  type Level,
  type RaidState,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const run = (level: Level, disks: number, ops: string) =>
  simulate({ level, disks, ops: parseOps(ops) });
const last = (level: Level, disks: number, ops: string): RaidState =>
  run(level, disks, ops).at(-1)!.state;
const iosOf = (level: Level, disks: number, ops: string) => {
  const s = last(level, disks, ops);
  return s.stats.reads + s.stats.writes;
};

describe('RAID 10 mirror pairs are independent', () => {
  it('rebuilds a disk of a healthy pair while another pair is lost, and reads through it', () => {
    // pair (0,1) loses both copies; disk 2 of pair (2,3) fails and is replaced
    const trace = simulate({ level: 'raid10', disks: 4, ops: parseOps('f0 f1 f2 rb2 r1') });
    const keys = trace.map((s) => s.narration.key);
    expect(keys).not.toContain('step.rebuildLost');
    expect(keys).toContain('step.rebuildCopy');
    expect(keys).toContain('step.readOk');
    expect(keys).not.toContain('step.readLost');
    // lbn 0 lives only on the lost pair
    const lost = simulate({ level: 'raid10', disks: 4, ops: parseOps('f0 f1 r0') });
    expect(lost.map((s) => s.narration.key)).toContain('step.readLost');
  });
});

describe('layout and parity', () => {
  it('every stripe is consistent at the start (P = XOR of data, Q matches)', () => {
    for (const level of LEVELS)
      for (const n of DISK_RANGE[level]) {
        const s = run(level, n, '')[0]!.state;
        for (let st = 0; st < STRIPES; st++) {
          const lay = layout(level, n, st);
          const data = Array.from(
            { length: dataCols(level, n) },
            (_, c) => s.cells[lay.findIndex((x) => x.kind === 'data' && x.col === c)]![st]!.value!,
          );
          const { p, q } = parityOf(level, data);
          lay.forEach((sl, d) => {
            const v = s.cells[d]![st]!.value;
            if (sl.kind === 'P') expect(v).toBe(p);
            if (sl.kind === 'Q') expect(v).toBe(q);
          });
        }
      }
  });

  it('RAID 5 rotates the parity block over the disks', () => {
    const where = Array.from({ length: 4 }, (_, st) =>
      layout('raid5', 4, st).findIndex((x) => x.kind === 'P'),
    );
    expect(where).toEqual([3, 2, 1, 0]);
  });

  it('capacity and fault tolerance', () => {
    expect(capacity('raid0', 4)).toBe(1);
    expect(capacity('raid5', 4)).toBe(0.75);
    expect(capacity('raid6', 5)).toBe(0.6);
    expect(capacity('raid10', 4)).toBe(0.5);
    expect(faultTolerance('raid6')).toBe(2);
    expect(totalBlocks('raid5', 4)).toBe(12);
  });
});

describe('I/O counts', () => {
  it('a small write costs 1 (RAID 0), 2 (mirrors), 4 (RAID 5) and 6 (RAID 6) I/Os', () => {
    expect(iosOf('raid0', 4, 'w1=5')).toBe(1);
    expect(iosOf('raid1', 2, 'w0=5')).toBe(2);
    expect(iosOf('raid10', 4, 'w1=5')).toBe(2);
    expect(iosOf('raid5', 4, 'w1=5')).toBe(4);
    expect(iosOf('raid6', 5, 'w1=5')).toBe(6);
    for (const l of LEVELS) {
      const { reads, writes } = smallWriteIos(l);
      expect(reads + writes).toBe(iosOf(l, DISK_RANGE[l][0]!, 'w1=5'));
    }
  });
});

describe('failures and rebuild', () => {
  it('RAID 5 reads a failed disk’s block by XOR and returns the right value', () => {
    const before = last('raid5', 4, 'r0').cells;
    const t = run('raid5', 4, 'f0 r0');
    const read = t.filter((x) => x.state.stage === 'read').at(-1)!.state;
    expect(read.result).toBe(
      before[layout('raid5', 4, 0).findIndex((x) => x.col === 0 && x.kind === 'data')]![0]!.value,
    );
    expect(read.last.reads).toBe(3);
  });

  it('RAID 5 survives one failure and loses data on two', () => {
    expect(last('raid5', 4, 'f1').lost).toBe(false);
    expect(last('raid5', 4, 'f1 f2').lost).toBe(true);
  });

  it('RAID 6 survives two failures and rebuilds them exactly', () => {
    const fresh = run('raid6', 5, '')[0]!.state.cells;
    const s = last('raid6', 5, 'f0 f3 rb0 rb3');
    expect(s.lost).toBe(false);
    expect(s.failed.some(Boolean)).toBe(false);
    expect(s.cells).toEqual(fresh);
  });

  it('RAID 6 reconstructs a block with two failed disks', () => {
    const fresh = run('raid6', 5, '')[0]!.state.cells;
    const t = run('raid6', 5, 'f0 f1 r0 r1');
    const reads = t
      .filter((x) => x.narration.key === 'step.readDegraded')
      .map((x) => x.state.result);
    expect(reads.length).toBeGreaterThan(0);
    // block 0 sits on disk 1 (disk 0 holds Q in stripe 0): it must come back unchanged
    expect(reads[0]).toBe(fresh[1]![0]!.value);
    expect(last('raid6', 5, 'f0 f1').lost).toBe(false);
  });

  it('mirrors: losing both copies loses data; losing one does not', () => {
    expect(last('raid10', 4, 'f0').lost).toBe(false);
    expect(last('raid10', 4, 'f0 f1').lost).toBe(true);
    expect(last('raid10', 4, 'f0 f2').lost).toBe(false);
    expect(last('raid1', 2, 'f0').lost).toBe(false);
  });

  it('RAID 0 loses data on the first failure', () => {
    expect(last('raid0', 4, 'f2').lost).toBe(true);
  });

  it('a write while degraded keeps the data readable after rebuild', () => {
    const s = last('raid5', 4, 'f1 w4=9 rb1');
    const t = run('raid5', 4, 'f1 w4=9 rb1 r4');
    expect(s.lost).toBe(false);
    expect(t.at(-2)!.state.result).toBe(9);
  });

  it('degraded writes: healthy target keeps read-modify-write, failed target does reconstruct-write, dead parity writes data only', () => {
    expect(iosOf('raid5', 4, 'f0 w1=9')).toBe(4); // target alive, parity alive
    expect(iosOf('raid5', 4, 'f3 w1=9')).toBe(1); // parity disk of stripe 0 failed: data only
    const s = last('raid5', 4, 'f1 w1=9'); // target failed: read the other 2 data blocks, write parity
    expect(s.stats.reads).toBe(2);
    expect(s.stats.writes).toBe(1);
    expect(last('raid5', 4, 'f0 w1=9 rb0').lost).toBe(false);
  });

  it('RAID 6 rebuild of one disk reads n − 2 blocks per stripe', () => {
    const t = run('raid6', 5, 'f0 rb0');
    for (const x of t.filter((y) => y.narration.key === 'step.rebuildXor'))
      expect(x.state.last.reads).toBe(3);
  });

  it('RAID 6 degraded RMW write adapts narration when P or Q disk has failed', () => {
    const lay = layout('raid6', 5, 0);
    const dP = lay.findIndex((x) => x.kind === 'P');
    const dQ = lay.findIndex((x) => x.kind === 'Q');

    const healthy = run('raid6', 5, 'w0=9');
    expect(healthy.find((s) => s.state.stage === 'compute')!.narration.key).toBe(
      'step.rmwCompute6',
    );

    const beforeP = run('raid6', 5, `f${dP}`);
    const oldQ = beforeP.at(-1)!.state.cells[dQ]![0]!.value!;
    const pDead = run('raid6', 5, `f${dP} w0=9 rb${dP} r0`);
    const pDeadCompute = pDead.find((s) => s.state.stage === 'compute')!;
    expect(pDeadCompute.narration.key).toBe('step.rmwCompute6Q');
    expect(pDeadCompute.narration.params!.oldQ).toBe(oldQ);
    expect(pDeadCompute.state.result).toBe(pDeadCompute.narration.params!.q);
    expect(pDead.at(-2)!.state.result).toBe(9);

    const qDead = run('raid6', 5, `f${dQ} w0=9 rb${dQ} r0`);
    const qDeadCompute = qDead.find((s) => s.state.stage === 'compute')!;
    expect(qDeadCompute.narration.key).toBe('step.rmwCompute');
    expect(qDead.at(-2)!.state.result).toBe(9);
  });

  it('writes to a lost block are refused (mirrors and RAID 0 as well)', () => {
    expect(run('raid10', 4, 'f0 f1 w0=5').map((x) => x.narration.key)).toContain('step.writeLost');
    expect(last('raid0', 4, 'f0 w0=5').stats.writes).toBe(0);
  });

  // Fix16 M-U17-01: the whole-array "lost" flag refused writes to healthy disks that reads served
  it('a block on a healthy disk or pair is still written and read back on a lost array', () => {
    const r10 = run('raid10', 4, 'f0 f1 w3=5 r3');
    expect(r10.map((x) => x.narration.key)).not.toContain('step.writeLost');
    expect(r10.at(-2)!.state.result).toBe(5);
    const r0 = run('raid0', 3, 'f0 w2=7 r2');
    expect(r0.map((x) => x.narration.key)).not.toContain('step.writeLost');
    expect(r0.at(-2)!.state.result).toBe(7);
    // a parity stripe that cannot be solved refuses even a write to a healthy disk
    expect(run('raid5', 4, 'f0 f2 w1=3').map((x) => x.narration.key)).toContain('step.writeLost');
    expect(
      run('raid0', 4, 'f0 w0=5').find((x) => x.narration.key === 'step.writeLost')!.narration
        .params,
    ).toMatchObject({ lbn: 0 });
  });

  // Fix16 L-U17-02, L-U17-V-01
  it('a stripe that cannot be rebuilt reads nothing; a RAID 10 pair rebuilt next to a lost pair is summed up', () => {
    for (const x of run('raid5', 4, 'f0 f2 rb0'))
      if (x.narration.key === 'step.rebuildLost') expect(x.state.reading).toEqual([]);
    const keys = run('raid10', 4, 'f0 f1 f2 rb2').map((x) => x.narration.key);
    expect(keys.at(-2)).toBe('step.rebuildDoneLost');
    expect(keys).not.toContain('step.rebuildLost');
  });

  // Fix16 L-U17-04: a degraded read reconstructs (RAID 6 may need Q), not "XOR the rest"
  it('the degraded-read code line names reconstruction, not a plain XOR', () => {
    const text = code.code
      .split('\n')
      .filter((_, i) => code.marks['read-degraded']!.includes(i + 1));
    expect(text.join('\n')).toMatch(/reconstruct\(lbn\)/);
    expect(text.join('\n')).not.toMatch(/XOR the rest/);
  });

  it('ignores a repeated failure and a replace of a healthy disk', () => {
    const st = run('raid5', 4, 'f1 f1 rb2').map((x) => x.state.stage);
    expect(st.filter((x) => x === 'ignored')).toHaveLength(2);
  });
});

describe('model check over random scripts', () => {
  it('reads always return the last written value while the array is not lost, rebuilds restore consistency', () => {
    let seed = 2024;
    const rnd = (n: number) => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed % n;
    };
    for (const level of LEVELS)
      for (const n of DISK_RANGE[level]) {
        const total = totalBlocks(level, n);
        for (let k = 0; k < 12; k++) {
          const ops: string[] = [];
          for (let i = 0; i < MAX_OPS; i++) {
            const c = rnd(10);
            ops.push(
              c < 4
                ? `w${rnd(total)}=${rnd(16)}`
                : c < 7
                  ? `r${rnd(total)}`
                  : c < 8
                    ? `f${rnd(n)}`
                    : `rb${rnd(n)}`,
            );
          }
          const t = simulate({ level, disks: n, ops: parseOps(ops.join(' ')) });
          const expected = Array.from({ length: total }, (_, b) => (b * 5 + 3) % 16);
          let broken = false;
          t.forEach((step) => {
            const st = step.state;
            if (st.lost) broken = true;
            if (broken) return;
            if (step.narration.key === 'step.writeReq' && st.op?.kind === 'write')
              expected[st.op.lbn] = st.op.value;
            if (st.stage === 'read' && st.op?.kind === 'read' && st.result !== null)
              expect(st.result, `${level}/${n} ${ops.join(' ')}`).toBe(expected[st.op.lbn]);
          });
        }
      }
  });

  it('caps operations, clamps garbage and round-trips text', () => {
    expect(
      normalize({ level: 'raid5', disks: 4, ops: Array(40).fill({ kind: 'read', lbn: 0 }) }).ops,
    ).toHaveLength(MAX_OPS);
    const n = normalize({
      level: 'raid6' as Level,
      disks: 3,
      ops: [{ kind: 'write', lbn: 999, value: 99 }],
    });
    expect(n.disks).toBe(4);
    expect(n.ops[0]).toMatchObject({ lbn: totalBlocks('raid6', 4) - 1, value: 15 });
    expect(() => simulate({ level: 'x' as Level, disks: NaN, ops: [null as never] })).not.toThrow();
    expect(formatOps(parseOps('w5=9 r3 f2 rb2'))).toBe('w5=9 r3 f2 rb2');
  });
});

describe('presets', () => {
  it('emit valid strings keys and code marks, and are not lost unless intended', () => {
    for (const p of PRESETS)
      for (const s of simulate(p.input)) {
        expect(strings.en).toHaveProperty(s.narration.key);
        for (const m of s.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    expect(simulate(PRESETS.find((p) => p.id === 'raid5-two')!.input).at(-1)!.state.lost).toBe(
      true,
    );
    expect(simulate(PRESETS.find((p) => p.id === 'raid6-two')!.input).at(-1)!.state.lost).toBe(
      false,
    );
  });
  it('every code mark is highlighted by some step (no dead or orphaned //@ tags)', () => {
    const traces = [
      ...PRESETS.map((p) => simulate(p.input)),
      run('raid0', 2, 'w0=1 r0'),
      run('raid1', 2, 'w0=1 f0 r0'),
      // Fail each disk in turn, so one run loses the parity of stripe 0 (data-only write).
      ...[0, 1, 2, 3].map((d) => run('raid5', 4, `f${d} w0=1 r0`)),
      run('raid5', 4, 'f0 f1 w0=1'),
      run('raid6', 5, 'f1 w0=1'), // degraded RAID 6 write: Q is recomputed too
    ];
    expect(unusedMarks(code, traces)).toEqual([]);
    // Each outcome highlights its own line.
    const marksOf = (t: ReturnType<typeof run>) => t.flatMap((x) => x.marks ?? []);
    expect(marksOf(run('raid5', 4, 'f0 f1 w0=1'))).toContain('write-lost');
    expect(marksOf(run('raid5', 4, 'f0 f2 r0'))).toContain('read-lost');
  });
  it('write steps frame only written cells; refused and summary steps highlight no code', () => {
    for (const p of PRESETS)
      for (const st of simulate(p.input)) {
        if (st.narration.key === 'step.degWrite' || st.narration.key === 'step.rmwWrite')
          expect(st.state.reading, `${p.id}: ${st.narration.key}`).toEqual([]);
        if (st.narration.key.startsWith('step.rebuildDone')) expect(st.marks).toEqual([]);
      }
    const byKey = (t: ReturnType<typeof run>, k: string) => t.find((x) => x.narration.key === k)!;
    expect(byKey(run('raid5', 4, 'rb2'), 'step.notFailed').marks).toEqual([]);
    expect(byKey(run('raid5', 4, 'f1 f1'), 'step.alreadyFailed').marks).toEqual([]);
    for (const v of Object.values(strings.en))
      expect(v).not.toMatch(/\{[rw]\} (reads|writes)|write\(s\)/);
  });
});

describe('per-step I/O, compute frames and parity narration (Fix4 M-mass-storage-03, L-04/05/06)', () => {
  const scripts = [
    'w0=1 r0 w1=2',
    'f0 w0=1 w1=2 r0 rb0 r1',
    'f1 w0=3 w1=4 rb1',
    'f0 f1 w0=1 w2=5 rb0 rb1',
    'f2 f3 w0=1 w1=6 rb2',
    'f0 f2 w0=1 w3=7 rb0',
  ];
  const all = LEVELS.flatMap((level) =>
    DISK_RANGE[level].flatMap((disks) => scripts.map((ops) => ({ level, disks, ops }))),
  );

  it('the step counter shows only the I/O of this step', () => {
    for (const { level, disks, ops } of all) {
      const t = run(level, disks, ops);
      t.forEach((x, i) => {
        const prev = i === 0 ? { reads: 0, writes: 0 } : t[i - 1]!.state.stats;
        expect(x.state.last, `${level}/${disks} ${ops} #${i} ${x.narration.key}`).toEqual({
          reads: x.state.stats.reads - prev.reads,
          writes: x.state.stats.writes - prev.writes,
        });
      });
      expect(t.at(-1)!.state.last).toEqual({ reads: 0, writes: 0 });
    }
  });

  it('a compute step frames no cell as being read', () => {
    for (const { level, disks, ops } of all)
      for (const x of run(level, disks, ops))
        if (x.state.stage === 'compute') expect(x.state.reading).toEqual([]);
  });

  it('a degraded RAID 6 write narrates only the parity that survives', () => {
    for (const disks of DISK_RANGE.raid6)
      for (const ops of scripts) {
        const t = run('raid6', disks, ops);
        t.forEach((x, i) => {
          const k = x.narration.key;
          if (k !== 'step.degCompute6' && k !== 'step.degCompute' && k !== 'step.degCompute6Q')
            return;
          const write = t[i + 1]!;
          const kinds = write.state.writing.map(([d, st]) => layout('raid6', disks, st)[d]!.kind);
          const expected =
            kinds.includes('P') && kinds.includes('Q')
              ? 'step.degCompute6'
              : kinds.includes('P')
                ? 'step.degCompute'
                : 'step.degCompute6Q';
          expect(k, `${disks} ${ops} #${i}`).toBe(expected);
          expect(x.marks?.includes('deg-compute-q')).toBe(kinds.includes('Q'));
        });
      }
    // stripe 0 of 5-disk RAID 6: Q on disk 0, data 0 on disk 1, P on disk 4
    const keys = (ops: string) => run('raid6', 5, ops).map((x) => x.narration.key);
    expect(keys('f0 f1 w0=1')).toContain('step.degCompute');
    expect(keys('f1 f4 w0=1')).toContain('step.degCompute6Q');
    expect(keys('f1 w0=1')).toContain('step.degCompute6');
  });

  it('a mirror rebuild highlights the copy line, a parity rebuild the reconstruct line', () => {
    const marksOf = (level: Level, disks: number) =>
      run(level, disks, 'f0 rb0')
        .filter((x) => x.narration.key.startsWith('step.rebuild') && x.state.writing.length > 0)
        .map((x) => x.marks);
    for (const m of marksOf('raid1', 2))
      expect(m).toEqual(['rebuild', 'rebuild-copy', 'rebuild-write']);
    for (const m of marksOf('raid10', 4))
      expect(m).toEqual(['rebuild', 'rebuild-copy', 'rebuild-write']);
    for (const m of marksOf('raid5', 4))
      expect(m).toEqual(['rebuild', 'rebuild-xor', 'rebuild-write']);
  });
  it('Fix6: rebuilding one disk while another is still failed does not claim full redundancy', () => {
    const p = PRESETS.find((x) => x.id === 'raid6-two')!;
    const keys = simulate(p.input)
      .filter((x) => x.narration.key.startsWith('step.rebuildDone'))
      .map((x) => [x.narration.key, x.narration.params?.f]);
    expect(keys).toEqual([
      ['step.rebuildDoneDegraded', [3]],
      ['step.rebuildDone', []],
    ]);
  });
  it('Fix6: RAID 10 with two pairs degraded names both failed disks', () => {
    const steps = simulate({ level: 'raid10', disks: 6, ops: parseOps('w1=5 f0 f2 f4 rb0') });
    const done = steps.find((x) => x.narration.key.startsWith('step.rebuildDone'))!;
    expect(done.narration.key).toBe('step.rebuildDoneDegradedMany');
    expect(done.narration.params?.f).toEqual([2, 4]);
  });
});

describe('raid5-write preset (Fix13 S-raid-01)', () => {
  it('the new data differs from the old parity, so the parity formula reads unambiguously', () => {
    const preset = PRESETS.find((p) => p.id === 'raid5-write')!;
    const step = simulate(preset.input).find((s) => s.narration.key === 'step.rmwCompute')!;
    expect(step.narration.params).toEqual({ old: 7, v: 10, oldP: 9, p: 4 });
  });
});
