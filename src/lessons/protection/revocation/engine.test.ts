import { describe, expect, it } from 'vitest';
import { code } from './code';
import {
  DOMS,
  isRefusedStale,
  LIMITS,
  METHODS,
  simulate,
  statusOf,
  type Action,
  type Method,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const chain: Action[] = [
  { kind: 'grant', from: 'D1', to: 'D2' },
  { kind: 'grant', from: 'D2', to: 'D3' },
  { kind: 'grant', from: 'D1', to: 'D4' },
  { kind: 'revoke', target: 'D2' },
];
const statuses = (m: Method, extra: Action[] = []) => {
  const s = simulate(m, [...chain, ...extra]).at(-1)!.state;
  return DOMS.map((d) => statusOf(s, d));
};

describe('revocation methods', () => {
  it('back-pointers: immediate and selective — only D2 loses access', () => {
    expect(statuses('back')).toEqual(['valid', 'none', 'valid', 'valid']);
  });

  it('indirection: copies share an entry and die with it; D4 has its own entry', () => {
    expect(statuses('indirect')).toEqual(['valid', 'none', 'none', 'valid']);
  });

  it('keys: general — everyone but the owner loses access', () => {
    expect(statuses('key')).toEqual(['valid', 'dead', 'dead', 'dead']);
  });

  it('reacquisition: delayed — D2 keeps working until its capability expires', () => {
    expect(statuses('reacq')).toEqual(['valid', 'pending', 'valid', 'valid']);
    expect(statuses('reacq', [{ kind: 'tick' }])).toEqual(['valid', 'stale', 'stale', 'stale']);
    const after = statuses('reacq', [
      { kind: 'tick' },
      { kind: 'reacquire', dom: 'D2' },
      { kind: 'reacquire', dom: 'D3' },
    ]);
    expect(after).toEqual(['valid', 'none', 'valid', 'stale']);
    // Once D2 has lost its capability, granting it again lifts the revocation: the new
    // capability survives the next refresh.
    const regranted = statuses('reacq', [
      { kind: 'tick' },
      { kind: 'reacquire', dom: 'D2' },
      { kind: 'grant', from: 'D1', to: 'D2' },
      { kind: 'tick' },
      { kind: 'reacquire', dom: 'D2' },
    ]);
    expect(regranted[1]).toBe('valid');
  });

  it('use reports success or failure for the right reason', () => {
    const t = simulate('reacq', [...chain, { kind: 'use', dom: 'D2' }]);
    expect(t.at(-1)!.narration.key).toBe('step.usePending');
    expect(simulate('key', [...chain, { kind: 'use', dom: 'D3' }]).at(-1)!.narration.key).toBe(
      'step.useDead',
    );
    expect(simulate('back', [...chain, { kind: 'use', dom: 'D2' }]).at(-1)!.narration.key).toBe(
      'step.useNone',
    );
  });

  it('revoking “all” spares only the owner under every method', () => {
    const acts: Action[] = [
      { kind: 'grant', from: 'D1', to: 'D2' },
      { kind: 'grant', from: 'D1', to: 'D3' },
      { kind: 'revoke', target: 'all' },
      { kind: 'tick' },
      { kind: 'reacquire', dom: 'D2' },
      { kind: 'reacquire', dom: 'D3' },
    ];
    for (const m of METHODS) {
      const s = simulate(m, acts).at(-1)!.state;
      expect(statusOf(s, 'D2') === 'valid', m).toBe(false);
      expect(statusOf(s, 'D3') === 'valid', m).toBe(false);
      expect(['valid', 'stale'], m).toContain(statusOf(s, 'D1'));
    }
  });

  it('never throws on malformed or worst-case input and respects LIMITS', () => {
    for (const m of METHODS) {
      const bad = simulate(m, [
        { kind: 'grant', from: 'D2', to: 'D3' },
        { kind: 'grant', from: 'D1', to: 'D1' },
        { kind: 'revoke', target: 'D1' },
        { kind: 'reacquire', dom: 'D4' },
        { kind: 'use', dom: 'D4' },
      ]);
      expect(bad.at(-1)!.state.caps).toHaveLength(1);
      const many: Action[] = Array.from({ length: 300 }, (_, i) =>
        i % 2
          ? { kind: 'revoke', target: 'all' }
          : { kind: 'grant', from: 'D1', to: DOMS[(i % 3) + 1]! },
      );
      expect(simulate(m, many)).toHaveLength(LIMITS.maxActions + 1);
    }
  });

  it('every preset step emits valid strings keys and code marks under every method', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const m of METHODS)
      for (const p of PRESETS)
        for (const step of simulate(m, p.actions)) {
          expect(keys.has(step.narration.key), `${m}/${p.id}:${step.narration.key}`).toBe(true);
          for (const mark of step.marks ?? [])
            expect(code.marks[mark], `${m}/${p.id}:${mark}`).toBeDefined();
        }
  });

  it('key method: a domain whose capability died can be granted a fresh one', () => {
    const s = simulate('key', [...chain, { kind: 'grant', from: 'D1', to: 'D2' }]).at(-1)!.state;
    expect(statusOf(s, 'D2')).toBe('valid');
    expect(s.caps.filter((c) => c.holder === 'D2')).toHaveLength(1);
  });
  it('a copy from a non-owner does not lift the owner’s denial', () => {
    const t = simulate('reacq', [
      { kind: 'grant', from: 'D1', to: 'D2' },
      { kind: 'grant', from: 'D1', to: 'D3' },
      { kind: 'revoke', target: 'D3' },
      { kind: 'tick' },
      { kind: 'reacquire', dom: 'D3' },
      { kind: 'reacquire', dom: 'D2' },
      { kind: 'grant', from: 'D2', to: 'D3' },
    ]);
    expect(t.at(-1)!.narration.key).toBe('step.grantCopy.reacq');
    const end = t.at(-1)!.state;
    expect(end.denied).toContain('D3');
    expect(statusOf(end, 'D3')).toBe('pending');
  });
  it('a grant from a domain with no usable capability is refused without highlighting code', () => {
    const t = simulate('back', [{ kind: 'grant', from: 'D2', to: 'D3' }]);
    expect(t.at(-1)!.narration.key).toBe('step.grantNoCap');
    expect(t.at(-1)!.marks).toEqual([]);
  });
  it('revoking everyone when nobody else holds anything has its own wording', () => {
    for (const m of ['back', 'indirect'] as Method[]) {
      const t = simulate(m, [{ kind: 'revoke', target: 'all' }]);
      expect(t.at(-1)!.narration.key, m).toBe('step.revokeNoneAll');
    }
  });

  // Fix4 M-protection-01: "revoke everyone" under back-pointers / indirection used the single-target
  // sentences ("copies held by other domains … stay valid", "the table entry behind everyone's").
  it('revoking everyone at once under back-pointers and indirection uses its own sentences', () => {
    const all = PRESETS.find((p) => p.id === 'all')!.actions.slice(0, 4);
    const back = simulate('back', all).at(-1)!;
    expect(back.narration.key).toBe('step.revokeBackAll');
    expect(back.narration.params?.lost).toEqual(['D2', 'D3', 'D4']);
    const ind = simulate('indirect', all).at(-1)!;
    expect(ind.narration.key).toBe('step.revokeIndirectAll');
    expect(ind.narration.params?.entries).toEqual(['#2', '#3', '#4']);
    // a single target keeps the selective wording
    expect(simulate('back', chain).at(-1)!.narration.key).toBe('step.revokeBack');
    expect(simulate('indirect', chain).at(-1)!.narration.key).toBe('step.revokeIndirect');
  });

  // Fix4 L-protection-03 (phase 4): "revoke everyone" under reacquisition had zh 「把 所有人 加入」;
  // it now has its own sentence, and lists are arrays the locale joins.
  it('revoking everyone under reacquisition uses its own sentence', () => {
    const all = PRESETS.find((p) => p.id === 'all')!.actions.slice(0, 4);
    const reacq = simulate('reacq', all).at(-1)!;
    expect(reacq.narration.key).toBe('step.revokeReacqAll');
  });

  // Fix4 L-protection-07
  it('reacquisition: the owner can re-issue an expired capability', () => {
    const t = simulate('reacq', [
      { kind: 'grant', from: 'D1', to: 'D2' },
      { kind: 'tick' },
      { kind: 'grant', from: 'D1', to: 'D2' },
    ]);
    expect(t.at(-1)!.narration.key).toBe('step.grantOwner.reacq');
    expect(statusOf(t.at(-1)!.state, 'D2')).toBe('valid');
    expect(t.at(-1)!.state.caps.filter((c) => c.holder === 'D2')).toHaveLength(1);
    // a working capability is still not granted twice
    const twice = simulate('reacq', [
      { kind: 'grant', from: 'D1', to: 'D2' },
      { kind: 'grant', from: 'D1', to: 'D2' },
    ]);
    expect(twice.at(-1)!.narration.key).toBe('step.hasCap');
  });
  it('reacquisition: revoking a domain with nothing left to expire says so', () => {
    expect(simulate('reacq', [{ kind: 'revoke', target: 'D2' }]).at(-1)!.narration.key).toBe(
      'step.revokeReacqIdle',
    );
    const expired = simulate('reacq', [
      { kind: 'grant', from: 'D1', to: 'D2' },
      { kind: 'tick' },
      { kind: 'revoke', target: 'all' },
    ]);
    expect(expired.at(-1)!.narration.key).toBe('step.revokeReacqIdleAll');
    expect(expired.at(-1)!.state.denied).toEqual(['D2', 'D3', 'D4']);
    const working = simulate('reacq', [
      { kind: 'grant', from: 'D1', to: 'D2' },
      { kind: 'revoke', target: 'D2' },
    ]);
    expect(working.at(-1)!.narration.key).toBe('step.revokeReacq');
  });
  it('the pending-use sentence does not claim nothing has expired', () => {
    expect(strings.en['step.usePending']).not.toContain('nothing has expired');
    expect(strings['zh-TW']['step.usePending']).not.toContain('還沒有任何東西到期');
  });

  // Fix4 L-protection-06: the main condition line lights up; the key line only under keys.
  it('use highlights the capability check, and the key comparison only under keys', () => {
    expect(code.marks['use']).toHaveLength(2);
    expect(code.marks['use-key']).toHaveLength(1);
    for (const m of METHODS) {
      const marks = simulate(m, [{ kind: 'use', dom: 'D1' }]).at(-1)!.marks ?? [];
      expect(marks.includes('use-key'), m).toBe(m === 'key');
      expect(marks).toContain('use');
    }
  });
});

describe('Fix14 L-revocation-02: keys method revoking a domain with no working capability', () => {
  const grant: Action = { kind: 'grant', from: 'D1', to: 'D2' };
  it('still replaces the key (no copies are tracked) but does not speak of a revoked holder', () => {
    const t = simulate('key', [grant, { kind: 'revoke', target: 'D4' }]);
    const last = t.at(-1)!;
    expect(last.narration.key).toBe('step.revokeKeyIdle');
    expect(last.state.masterKey).toBe(2);
    expect(statusOf(last.state, 'D2')).toBe('dead');
    expect(last.marks).toEqual(['revoke-key']);
  });
  it('a target with a working capability keeps the original sentence', () => {
    const t = simulate('key', [
      grant,
      { kind: 'grant', from: 'D1', to: 'D3' },
      { kind: 'revoke', target: 'D2' },
    ]);
    expect(t.at(-1)!.narration.key).toBe('step.revokeKey');
    expect(t.at(-1)!.narration.params?.lost).toEqual(['D2', 'D3']);
  });
  it('revoking a holder of a dead capability, or everyone when nobody works, uses the idle keys', () => {
    const r: Action = { kind: 'revoke', target: 'D2' };
    // Fix16 L-U24-03: nobody holds a working capability any more -> nobody loses anything
    expect(simulate('key', [grant, r, r]).at(-1)!.narration.key).toBe('step.revokeKeyNobody');
    const all: Action = { kind: 'revoke', target: 'all' };
    expect(simulate('key', [all]).at(-1)!.narration.key).toBe('step.revokeKeyIdleAll');
    expect(simulate('key', [grant, all]).at(-1)!.narration.key).toBe('step.revokeKeyAll');
  });
  it('the idle sentences no longer mention a revoked holder', () => {
    for (const k of [
      'step.revokeKeyIdle',
      'step.revokeKeyIdleAll',
      'step.revokeKeyNobody',
    ] as const) {
      expect(strings.en[k]).not.toContain('revoked holder');
      expect(strings['zh-TW'][k]).not.toContain('被撤銷者');
    }
  });
});

describe('Fix16 L-U24-02/03, L-U24-V-01: revocation narration follows the state', () => {
  const g = (to: 'D2' | 'D3' | 'D4'): Action => ({ kind: 'grant', from: 'D1', to });
  const keyOf = (m: Parameters<typeof simulate>[0], a: Action[]) => simulate(m, a).at(-1)!;
  it('an expired capability on the denied list says reacquiring will fail too', () => {
    const t = keyOf('reacq', [
      g('D3'),
      { kind: 'revoke', target: 'D3' },
      { kind: 'tick' },
      { kind: 'use', dom: 'D3' },
    ]);
    expect(t.narration.key).toBe('step.useStaleDenied');
    expect(isRefusedStale(t.state, 'D3')).toBe(true);
    // the "all" preset: D3 is expired and denied at the use step
    const all = PRESETS.find((p) => p.id === 'all')!.actions.slice(0, 8);
    expect(keyOf('reacq', all).narration.key).toBe('step.useStaleDenied');
    // expired but not denied keeps the old sentence
    expect(
      keyOf('reacq', [g('D2'), { kind: 'tick' }, { kind: 'use', dom: 'D2' }]).narration.key,
    ).toBe('step.useStale');
  });
  it('revoking a domain already on the denied list changes nothing and says so', () => {
    const r: Action = { kind: 'revoke', target: 'D2' };
    const t = simulate('reacq', [g('D2'), r, r]);
    expect(t.at(-1)!.narration.key).toBe('step.revokeReacqAgain');
    expect(t.at(-1)!.state).toEqual({ ...t.at(-2)!.state, last: null });
    expect(t.at(-1)!.marks).toEqual([]);
    const all: Action = { kind: 'revoke', target: 'all' };
    expect(keyOf('reacq', [g('D2'), all, all]).narration.key).toBe('step.revokeReacqAgainAll');
    // only part of the targets already denied: the normal sentence
    expect(keyOf('reacq', [g('D2'), r, all]).narration.key).toBe('step.revokeReacqAll');
  });
  it('time passing with nothing left to expire says so', () => {
    expect(keyOf('reacq', [{ kind: 'tick' }]).narration.key).toBe('step.tickNothing');
    const twice = simulate('reacq', [g('D2'), { kind: 'tick' }, { kind: 'tick' }]);
    expect(twice.at(-1)!.narration.key).toBe('step.tickNothing');
    expect(twice.at(-1)!.state).toEqual(twice.at(-2)!.state);
    expect(twice.at(-2)!.narration.key).toBe('step.tick');
  });
  it('keys: the narration names who lost access', () => {
    const all = PRESETS.find((p) => p.id === 'all')!.actions.slice(0, 4);
    const a = keyOf('key', all);
    expect(a.narration.key).toBe('step.revokeKeyAll');
    expect(a.narration.params?.lost).toEqual(['D2', 'D3', 'D4']);
    // only the target holds one: no "not only the revoked holder's"
    const only = keyOf('key', [g('D2'), { kind: 'revoke', target: 'D2' }]);
    expect(only.narration.key).toBe('step.revokeKeyOnly');
    expect(only.narration.params?.lost).toEqual(['D2']);
    // the target holds nothing, but D2 loses access
    const idle = keyOf('key', [g('D2'), { kind: 'revoke', target: 'D3' }]);
    expect(idle.narration.key).toBe('step.revokeKeyIdle');
    expect(idle.narration.params?.lost).toEqual(['D2']);
    // nobody but the owner holds one
    expect(keyOf('key', [{ kind: 'revoke', target: 'D3' }]).narration.key).toBe(
      'step.revokeKeyNobody',
    );
  });
  it('the owner re-granting to a denied domain says it leaves the denied list', () => {
    const t = keyOf('reacq', [
      g('D2'),
      { kind: 'revoke', target: 'D2' },
      { kind: 'tick' },
      g('D2'),
    ]);
    expect(t.narration.key).toBe('step.grantOwnerUndeny');
    expect(t.state.denied).toEqual([]);
    // a plain owner grant keeps the method sentence
    expect(keyOf('reacq', [g('D2')]).narration.key).toBe('step.grantOwner.reacq');
  });
});
