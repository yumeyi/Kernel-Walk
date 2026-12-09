import { describe, expect, it } from 'vitest';
import { code } from './code';
import {
  CONFIG_MB,
  HOST_MB,
  KSM_DUP_MB,
  LIMITS,
  residentOf,
  simulate,
  summarize,
  type Action,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const last = (a: Action[]) => simulate(a).at(-1)!.state;
const sum = (a: Action[]) => summarize(last(a));
const preset = (id: string) => PRESETS.find((p) => p.id === id)!.actions;

describe('VM memory management', () => {
  it('four VMs promise 12 288 MB on an 8 192 MB host (150 %) yet use only what they touch', () => {
    const s = sum(preset('overcommit').slice(0, 4));
    expect(s.committed).toBe(4 * CONFIG_MB);
    expect(s.overcommit).toBeCloseTo(1.5, 10);
    expect(s.hostUsed).toBe(4 * 512);
    expect(s.hostSwap).toBe(0);
  });

  it('when working sets outgrow the host, the host swaps the excess', () => {
    const s = sum(preset('pressure'));
    expect(s.resident).toBe(4 * 2560);
    expect(s.hostSwap).toBe(4 * 2560 - HOST_MB);
  });

  it('a guest that frees memory keeps it backed on the host until the balloon takes it back', () => {
    const afterShrink = sum(preset('balloon').slice(0, 12));
    expect(afterShrink.hostUsed).toBe(4 * 2560); // backed memory did not shrink
    expect(afterShrink.hostSwap).toBeGreaterThan(0);
    const s = last(preset('balloon'));
    const m = summarize(s);
    expect(s.vms.every((v) => residentOf(v) === CONFIG_MB - 1536)).toBe(true);
    expect(m.hostUsed).toBe(4 * 1536);
    expect(m.hostSwap).toBe(0);
    expect(m.guestSwap).toBe(0);
  });

  it('a balloon larger than the free memory makes the guest swap, not the host', () => {
    const s = last([
      { kind: 'start', vm: 0 },
      { kind: 'demand', vm: 0, delta: 1536 }, // working set 2048
      { kind: 'balloon', vm: 0, delta: 1536 }, // usable 1536
    ]);
    expect(summarize(s).guestSwap).toBe(512);
    expect(
      simulate([
        { kind: 'start', vm: 0 },
        { kind: 'demand', vm: 0, delta: 1536 },
        { kind: 'balloon', vm: 0, delta: 1536 },
      ]).at(-1)!.narration.key,
    ).toBe('step.balloonSwap');
  });

  it('growing the working set past what the balloon leaves is swapped by the guest', () => {
    const t = simulate([
      { kind: 'start', vm: 0 },
      { kind: 'balloon', vm: 0, delta: 1536 }, // the guest keeps 1536 MB
      { kind: 'demand', vm: 0, delta: 1536 }, // working set past 1536 MB
    ]);
    expect(summarize(t.at(-1)!.state).guestSwap).toBeGreaterThan(0);
    expect(t.at(-1)!.narration.key).toBe('step.demandSwap');
  });

  it('KSM keeps one copy of identical pages and a write un-shares part of the saving', () => {
    const three = preset('ksm').slice(0, 3);
    expect(sum(three).saved).toBe(0);
    expect(sum([...three, { kind: 'ksm', on: true }]).saved).toBe(2 * 256);
    expect(sum(preset('ksm').slice(0, 5)).saved).toBe(2 * 256 - 128);
    expect(sum(preset('ksm')).saved).toBe(2 * 256 - 256);
  });

  it('refused or no-op actions leave the state unchanged (only the highlight is dropped)', () => {
    const before = last([{ kind: 'start', vm: 0 }]);
    for (const a of [
      { kind: 'start', vm: 0 },
      { kind: 'stop', vm: 3 },
      { kind: 'cow', vm: 0 },
      { kind: 'demand', vm: 2, delta: 256 },
      { kind: 'balloon', vm: 9, delta: 256 },
    ] as Action[])
      expect(last([{ kind: 'start', vm: 0 }, a])).toEqual({ ...before, focus: null });
  });

  it('copy-on-write needs a page that is actually merged with another running VM', () => {
    // KSM on but only one VM running: nothing is shared, so there is nothing to un-share.
    const alone: Action[] = [
      { kind: 'start', vm: 0 },
      { kind: 'ksm', on: true },
    ];
    expect(simulate([...alone, { kind: 'cow', vm: 0 }]).at(-1)!.narration.key).toBe('step.nocow');
    const pair: Action[] = [...alone, { kind: 'start', vm: 1 }, { kind: 'cow', vm: 0 }];
    expect(simulate(pair).at(-1)!.narration.key).toBe('step.cow');
  });

  it('never throws on worst-case input, respects limits and never reports negative memory', () => {
    const many: Action[] = Array.from({ length: 300 }, (_, i) => {
      const vm = i % 4;
      return [
        { kind: 'start', vm },
        { kind: 'demand', vm, delta: 9999 },
        { kind: 'balloon', vm, delta: -9999 },
        { kind: 'ksm', on: i % 2 === 0 },
      ][i % 4] as Action;
    });
    const t = simulate(many);
    expect(t).toHaveLength(LIMITS.maxActions + 1);
    for (const s of t) {
      const m = summarize(s.state);
      for (const v of [m.hostUsed, m.hostSwap, m.guestSwap, m.saved, m.resident])
        expect(v).toBeGreaterThanOrEqual(0);
    }
  });

  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.actions)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });

  // Fix4 M-virtualization-02: after a balloon squeeze, a shrinking working set was narrated as
  // "the host still backs … the guest freed those pages", although backing was below the demand.
  it('a working set shrinking below the backing is narrated by what is really backed', () => {
    const squeeze = [
      { kind: 'start', vm: 0 },
      ...Array.from({ length: 4 }, () => ({ kind: 'demand', vm: 0, delta: 256 })),
      ...Array.from({ length: 10 }, () => ({ kind: 'balloon', vm: 0, delta: 256 })),
      { kind: 'demand', vm: 0, delta: -256 },
    ] as Parameters<typeof simulate>[0];
    const end = simulate(squeeze).at(-1)!;
    expect(end.narration.key).toBe('step.demandDownSwap');
    expect(end.narration.params).toMatchObject({ demand: 1280, touched: 512, gswap: 768 });
    const fit = simulate([
      { kind: 'start', vm: 0 },
      { kind: 'demand', vm: 0, delta: 1536 },
      { kind: 'balloon', vm: 0, delta: 1536 },
      { kind: 'demand', vm: 0, delta: -512 },
    ]).at(-1)!;
    expect(fit.narration.key).toBe('step.demandDownFit');
    expect(fit.narration.params).toMatchObject({ demand: 1536, touched: 1536, gswap: 0 });
    const freed = simulate([
      { kind: 'start', vm: 0 },
      { kind: 'demand', vm: 0, delta: 512 },
      { kind: 'demand', vm: 0, delta: -256 },
    ]).at(-1)!;
    expect(freed.narration.key).toBe('step.demandDown');
    expect(Number(freed.narration.params?.touched)).toBeGreaterThan(
      Number(freed.narration.params?.demand),
    );
  });

  // Fix4 S-virtualization-01: the mergeable part is only part of the working set, so KSM never
  // looks as if it merged everything (3 VMs × 512 MB used to end at 512 MB on the host).
  it('KSM merges only the identical part of each working set', () => {
    const on = sum(preset('ksm').slice(0, 4));
    expect(on.resident).toBe(3 * 512);
    expect(on.saved).toBe(2 * KSM_DUP_MB);
    expect(on.hostUsed).toBe(3 * 512 - 2 * KSM_DUP_MB);
    expect(KSM_DUP_MB).toBeLessThan(512);
  });

  // Fix4 S-virtualization-02: deflating part of the balloon while the guest still swaps says so.
  it('a partial deflate that still leaves the guest short is narrated with the guest swap', () => {
    const squeezed: Action[] = [
      { kind: 'start', vm: 0 },
      { kind: 'demand', vm: 0, delta: 1536 },
      ...Array.from({ length: 4 }, (): Action => ({ kind: 'balloon', vm: 0, delta: 512 })),
    ];
    const part = simulate([...squeezed, { kind: 'balloon', vm: 0, delta: -256 }]).at(-1)!;
    expect(part.narration.key).toBe('step.balloonDownSwap');
    expect(part.narration.params).toMatchObject({ balloon: 1792, avail: 1280, gswap: 768 });
    const full = simulate([...squeezed, { kind: 'balloon', vm: 0, delta: -2048 }]).at(-1)!;
    expect(full.narration.key).toBe('step.balloonDown');
    expect(full.narration.params).toMatchObject({ gswap: 0 });
  });
});

describe('Fix16 M-U26-01/02, L-U26-04/05, L-U26-V-01: narration and marks follow the state', () => {
  const start: Action = { kind: 'start', vm: 0 };
  const up: Action = { kind: 'demand', vm: 0, delta: 256 };
  const down: Action = { kind: 'demand', vm: 0, delta: -256 };
  const bUp: Action = { kind: 'balloon', vm: 0, delta: 256 };
  const bDown: Action = { kind: 'balloon', vm: 0, delta: -256 };
  const times = (n: number, a: Action): Action[] => Array.from({ length: n }, () => a);
  /** The presets plus pseudo-random action logs on two VMs. */
  const traces = () => {
    const acts: Action[] = [
      start,
      up,
      down,
      bUp,
      bDown,
      { kind: 'start', vm: 1 },
      { kind: 'demand', vm: 1, delta: 256 },
      { kind: 'ksm', on: true },
      { kind: 'cow', vm: 0 },
    ];
    const out = PRESETS.map((p) => simulate(p.actions));
    let seed = 7;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
    for (let k = 0; k < 400; k++)
      out.push(simulate(Array.from({ length: 30 }, () => acts[Math.floor(rnd() * acts.length)]!)));
    return out;
  };

  it('regrowing into pages already backed does not claim new backing', () => {
    const t = simulate([start, up, up, up, up, down, down, up]);
    expect(t.at(-1)!.narration.key).toBe('step.demandUpReuse');
    for (const tr of traces())
      tr.forEach((s, i) => {
        if (s.narration.key !== 'step.demandUp') return;
        const vm = s.state.focus!;
        expect(residentOf(s.state.vms[vm]!)).toBeGreaterThan(residentOf(tr[i - 1]!.state.vms[vm]!));
      });
  });

  it('a deflate that hands back never-used memory says nothing new is backed', () => {
    expect(simulate([start, bUp, bDown]).at(-1)!.narration.key).toBe('step.balloonDownNoBacking');
    // backing that does grow keeps the old key: touched 2048, the balloon squeezes it, then deflate
    const grow = simulate([start, ...times(6, up), ...times(6, bUp), ...times(6, down), bDown]);
    const last = grow.at(-1)!;
    expect(residentOf(last.state.vms[0]!)).toBeGreaterThan(residentOf(grow.at(-2)!.state.vms[0]!));
    expect(last.narration.key).toBe('step.balloonDown');
  });

  it('KSM with fewer than two running VMs says nothing can be merged', () => {
    const ksm: Action = { kind: 'ksm', on: true };
    expect(simulate([ksm]).at(-1)!.narration.key).toBe('step.ksmOnAlone');
    expect(simulate([start, ksm]).at(-1)!.narration.key).toBe('step.ksmOnAlone');
    expect(simulate([start, { kind: 'start', vm: 1 }, ksm]).at(-1)!.narration.key).toBe(
      'step.ksmOn',
    );
  });

  it('host swapping that starts, stops or changes is narrated and lights the swap lines', () => {
    const pressure = simulate(PRESETS.find((p) => p.id === 'pressure')!.actions);
    const p9 = pressure.at(-1)!;
    expect(summarize(p9.state).hostSwap).toBeGreaterThan(0);
    expect(p9.narration.params?.swapNote).toBe('starts');
    expect(p9.marks).toContain('host-swap');
    const balloon = simulate(PRESETS.find((p) => p.id === 'balloon')!.actions);
    const stops = balloon.filter((s) => s.narration.params?.swapNote === 'stops');
    expect(stops).toHaveLength(1);
    expect(stops[0]!.marks).toContain('host-swap');
    for (const tr of traces())
      tr.forEach((s, i) => {
        if (i === 0) return;
        const changed = summarize(s.state).hostSwap !== summarize(tr[i - 1]!.state).hostSwap;
        expect(Boolean(s.narration.params?.swapNote), s.narration.key).toBe(changed);
        expect((s.marks ?? []).includes('host-swap')).toBe(changed);
      });
  });

  it('marks name the lines that run: touch, shrink, balloon direction, guest swap', () => {
    for (const tr of traces())
      tr.forEach((s, i) => {
        if (i === 0) return;
        const prev = tr[i - 1]!.state;
        const vm = s.state.focus;
        const marks = s.marks ?? [];
        // a start backs its first 512 MB under its own line; `touch` is the working-set update
        if (
          s.narration.key.startsWith('step.demand') &&
          s.state.vms[vm!]!.touched > prev.vms[vm!]!.touched
        )
          expect(marks, s.narration.key).toContain('touch');
        else expect(marks, s.narration.key).not.toContain('touch');
        expect(marks.includes('guest-swap'), s.narration.key).toBe(/Swap$/.test(s.narration.key));
        if (s.narration.key.startsWith('step.demandDown')) expect(marks).toContain('demand-down');
      });
    for (const m of [
      'touch',
      'demand-down',
      'balloon-up',
      'balloon-down',
      'guest-swap',
      'host-swap',
    ])
      expect(code.marks[m], m).toBeDefined();
  });
});
