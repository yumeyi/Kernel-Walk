import { describe, expect, it } from 'vitest';
import { code } from './code';
import { LIMITS, ROOT, simulate, top, type Action } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const last = (a: Action[]) => simulate(a).at(-1)!.state;

describe('protection domains', () => {
  it('ring 3 cannot touch inner data; the same access works inside a gate', () => {
    expect(last([{ kind: 'touch', target: 'user' }]).faults).toBe(0);
    const s1 = last([{ kind: 'touch', target: 'kmem' }]);
    expect(s1.faults).toBe(1);
    expect(s1.last).toBe('fault');
    const s2 = last([
      { kind: 'call', gate: 'syscall' },
      { kind: 'touch', target: 'kmem' },
      { kind: 'touch', target: 'user' },
    ]);
    expect(s2.faults).toBe(0);
    expect(top(s2).ring).toBe(0);
  });

  it('a direct jump inward faults; return restores the caller ring', () => {
    const s = last([{ kind: 'jump', ring: 0 }]);
    expect(s.faults).toBe(1);
    expect(top(s).ring).toBe(3);
    const r = last([{ kind: 'call', gate: 'driver' }, { kind: 'ret' }]);
    expect(top(r).ring).toBe(3);
    expect(r.stack).toHaveLength(1);
  });

  it('gates lead only inward', () => {
    const t = simulate([
      { kind: 'call', gate: 'syscall' },
      { kind: 'call', gate: 'driver' },
    ]);
    expect(t.at(-1)!.narration.key).toBe('step.outward');
    expect(t.at(-1)!.state.stack).toHaveLength(2);
  });

  it('setuid changes the effective uid but not the ring', () => {
    const s = last([{ kind: 'exec', prog: 'passwd' }]);
    expect(top(s).euid).toBe(ROOT);
    expect(top(s).ring).toBe(3);
    expect(
      last([...[{ kind: 'exec', prog: 'passwd' } as Action], { kind: 'touch', target: 'kmem' }])
        .faults,
    ).toBe(1);
    expect(top(last([{ kind: 'exec', prog: 'ls' }])).euid).toBe(1000);
  });

  it('file access follows euid; setuid root can open shadow, alice cannot', () => {
    expect(last([{ kind: 'read', file: 'shadow' }]).faults).toBe(1);
    expect(last([{ kind: 'read', file: 'notes' }]).faults).toBe(0);
    expect(
      last([
        { kind: 'exec', prog: 'passwd' },
        { kind: 'read', file: 'shadow' },
      ]).faults,
    ).toBe(0);
    const t = simulate([
      { kind: 'exec', prog: 'passwd' },
      { kind: 'ret' },
      { kind: 'read', file: 'shadow' },
    ]);
    expect(t.at(-1)!.narration.key).toBe('step.fileDenied');
  });

  it('never throws on worst-case input and respects LIMITS', () => {
    const many: Action[] = Array.from({ length: 200 }, (_, i) =>
      i % 3 === 0
        ? { kind: 'exec', prog: 'passwd' }
        : i % 3 === 1
          ? { kind: 'call', gate: 'syscall' }
          : { kind: 'ret' },
    );
    const t = simulate(many);
    expect(t).toHaveLength(LIMITS.maxActions + 1);
    expect(Math.max(...t.map((x) => x.state.stack.length))).toBeLessThanOrEqual(LIMITS.maxDepth);
    expect(simulate([{ kind: 'ret' }]).at(-1)!.narration.key).toBe('step.retEmpty');
  });

  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.actions)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });

  // Fix4 L-protection-04 (decision §10.1-7): the user/supervisor note only where it applies.
  it('the U/S page-fault note appears only for a ring-3 access', () => {
    const user = simulate([{ kind: 'touch', target: 'lib' }]).at(-1)!;
    expect(user.narration.key).toBe('step.touchFaultUser');
    const inner = simulate([
      { kind: 'call', gate: 'driver' },
      { kind: 'touch', target: 'kmem' },
    ]).at(-1)!;
    expect(inner.narration.key).toBe('step.touchFault');
    expect(inner.state.faults).toBe(1);
    for (const loc of ['en', 'zh-TW'] as const) {
      expect(strings[loc]['step.touchFault']).not.toContain('#PF');
      expect(strings[loc]['step.touchFaultUser']).toContain('#PF');
    }
    expect(strings.en['step.touchFaultUser']).not.toContain('kernel memory');
  });

  // Fix4 L-protection-05: exec of a plain program does not light the setuid line.
  it('only a setuid exec highlights the setuid line', () => {
    expect(simulate([{ kind: 'exec', prog: 'ls' }]).at(-1)!.marks).toEqual(['exec']);
    expect(simulate([{ kind: 'exec', prog: 'passwd' }]).at(-1)!.marks).toEqual([
      'exec',
      'exec-setuid',
    ]);
    expect(code.marks['exec-setuid']).toHaveLength(1);
    expect(code.marks['exec']).not.toContain(code.marks['exec-setuid']![0]);
  });
});

describe('Fix14 protection-domains: SMAP note and the fault line', () => {
  it('L-protection-domains-02: a supervisor ring touching user data gets the SMAP note', () => {
    const r0 = simulate([
      { kind: 'call', gate: 'syscall' },
      { kind: 'touch', target: 'user' },
    ]).at(-1)!;
    expect(r0.narration.key).toBe('step.touchOkUser');
    const r1 = simulate([
      { kind: 'call', gate: 'driver' },
      { kind: 'touch', target: 'user' },
    ]).at(-1)!;
    expect(r1.narration.key).toBe('step.touchOkUser');
    expect(r1.marks).toEqual(['touch']);
    // ring 3 touching its own data, and ring 0 touching kernel data, keep the plain wording
    expect(simulate([{ kind: 'touch', target: 'user' }]).at(-1)!.narration.key).toBe(
      'step.touchOk',
    );
    expect(
      simulate([
        { kind: 'call', gate: 'syscall' },
        { kind: 'touch', target: 'kmem' },
      ]).at(-1)!.narration.key,
    ).toBe('step.touchOk');
    expect(strings.en['step.touchOkUser']).toContain('SMAP');
    expect(strings['zh-TW']['step.touchOkUser']).toContain('copy_from_user()');
  });

  it('S-protection-domains-01: the fault line names both #GP and #PF', () => {
    const line = code.code.split('\n')[code.marks['fault-touch']![0]! - 1]!;
    expect(line).toContain('raise protection fault (#GP / #PF)');
    expect(line).not.toContain('general-protection');
  });
});
