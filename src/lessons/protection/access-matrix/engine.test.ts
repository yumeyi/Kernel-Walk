import { describe, expect, it } from 'vitest';
import { code } from './code';
import { LIMITS, cell, simulate, type Action } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const last = (a: Action[]) => simulate(a).at(-1)!.state;

describe('access matrix', () => {
  it('access is allowed only if the cell holds the right', () => {
    expect(last([{ kind: 'access', right: 'read', obj: 'F1' }]).denied).toBe(0);
    // A copyable right (e.g. D1->F3 holds read*) grants direct access too, not only copy().
    const starStep = simulate([{ kind: 'access', right: 'read', obj: 'F3' }]).at(-1)!;
    expect(starStep.state.denied).toBe(0);
    expect(starStep.state.last).toMatchObject({ dom: 'D1', col: 'F3', ok: true });
    expect(starStep.narration.key).toBe('step.accessOk');
    const grantedStar = last([
      { kind: 'grant', right: 'write', obj: 'F1', to: 'D2', copyable: true },
      { kind: 'switch', to: 'D2' },
      { kind: 'access', right: 'write', obj: 'F1' },
    ]);
    expect(grantedStar.denied).toBe(0);
    const s = last([{ kind: 'access', right: 'write', obj: 'F2' }]);
    expect(s.denied).toBe(1);
    expect(s.last).toMatchObject({ dom: 'D1', col: 'F2', ok: false });
  });

  it('switch needs the switch right and changes the running row', () => {
    expect(last([{ kind: 'switch', to: 'D2' }]).current).toBe('D2');
    expect(last([{ kind: 'switch', to: 'D3' }]).current).toBe('D1');
    // no way back from D2 to D1: asymmetric
    expect(
      last([
        { kind: 'switch', to: 'D2' },
        { kind: 'switch', to: 'D1' },
      ]).current,
    ).toBe('D2');
  });

  it('copy needs the starred right and passes on a plain one (limited copy)', () => {
    const s = last([{ kind: 'copy', right: 'read', obj: 'F3', to: 'D2' }]);
    expect(cell(s.matrix, 'D2', 'F3')).toEqual(['read']);
    expect(cell(s.matrix, 'D1', 'F3')).toEqual(['read*']);
    const again = last([
      { kind: 'copy', right: 'read', obj: 'F3', to: 'D2' },
      { kind: 'switch', to: 'D2' },
      { kind: 'copy', right: 'read', obj: 'F3', to: 'D3' },
    ]);
    expect(again.denied).toBe(1);
    // Fix16 L-U24-01: the refused copy marks the copier's cell (the one lacking read*), not the receiver's
    expect(again.last).toEqual({ dom: 'D2', col: 'F3', ok: false });
    expect(last([{ kind: 'copy', right: 'write', obj: 'F3', to: 'D2' }]).denied).toBe(1);
  });

  it('owner may grant and delete in its column; control may delete in its row', () => {
    const g = last([{ kind: 'grant', right: 'write', obj: 'F1', to: 'D3', copyable: true }]);
    expect(cell(g.matrix, 'D3', 'F1')).toEqual(['write*']);
    expect(
      last([{ kind: 'grant', right: 'write', obj: 'F2', to: 'D3', copyable: false }]).denied,
    ).toBe(1);
    const d = simulate([
      { kind: 'switch', to: 'D2' },
      { kind: 'delete', right: 'read', obj: 'F3', from: 'D3' },
    ]);
    expect(cell(d.at(-1)!.state.matrix, 'D3', 'F3')).toEqual(['owner', 'write', 'execute']);
    expect(d.at(-1)!.marks).toEqual(['delete-control']);
    const own = simulate([{ kind: 'delete', right: 'read', obj: 'F1', from: 'D1' }]);
    expect(own.at(-1)!.marks).toEqual(['delete-owner']);
  });

  it('deleting a right also removes its copyable form', () => {
    const s = last([{ kind: 'delete', right: 'read', obj: 'F3', from: 'D1' }]);
    expect(s.denied).toBe(1);
    const t = last([
      { kind: 'grant', right: 'read', obj: 'F1', to: 'D2', copyable: true },
      { kind: 'delete', right: 'read', obj: 'F1', from: 'D2' },
    ]);
    expect(cell(t.matrix, 'D2', 'F1')).toEqual([]);
  });

  it('never throws on malformed or worst-case input and respects LIMITS', () => {
    const bad = simulate([
      { kind: 'copy', right: 'print', obj: 'F1', to: 'D2' },
      { kind: 'grant', right: 'read', obj: 'printer', to: 'D2', copyable: false },
      { kind: 'delete', right: 'read', obj: 'F2', from: 'D3' },
    ]);
    expect(bad.at(-1)!.state.denied).toBeLessThanOrEqual(3);
    const many: Action[] = Array.from({ length: 300 }, (_, i) => ({
      kind: 'grant',
      right: 'read',
      obj: 'F1',
      to: i % 2 ? 'D2' : 'D3',
      copyable: true,
    }));
    expect(simulate(many)).toHaveLength(LIMITS.maxActions + 1);
  });

  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.actions)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });

  // Fix4 L-protection-01: a copy or grant that leaves the cell as it was is a no-op, not a success.
  it('copy or grant of a right the receiver already holds is a no-op without highlight', () => {
    const prev: Action = { kind: 'access', right: 'read', obj: 'F1' };
    const cases: [Action[], string, string][] = [
      // D3 already holds plain read on F3
      [[prev, { kind: 'copy', right: 'read', obj: 'F3', to: 'D3' }], 'step.copyHeld', 'read'],
      // the owner already holds read on F1
      [
        [prev, { kind: 'grant', right: 'read', obj: 'F1', to: 'D1', copyable: false }],
        'step.grantHeld',
        'read',
      ],
      // D2 holds read* on F1: neither a plain grant nor a limited copy removes the star
      [
        [
          { kind: 'grant', right: 'read', obj: 'F1', to: 'D2', copyable: true },
          { kind: 'grant', right: 'read', obj: 'F1', to: 'D2', copyable: false },
        ],
        'step.grantHeld',
        'read*',
      ],
      [
        [
          { kind: 'grant', right: 'read', obj: 'F1', to: 'D2', copyable: true },
          { kind: 'grant', right: 'read', obj: 'F1', to: 'D1', copyable: true },
          { kind: 'copy', right: 'read', obj: 'F1', to: 'D2' },
        ],
        'step.copyHeld',
        'read*',
      ],
    ];
    for (const [acts, key, held] of cases) {
      const t = simulate(acts);
      const end = t.at(-1)!;
      expect(end.narration.key).toBe(key);
      expect(end.narration.params?.held).toBe(held);
      expect(end.marks).toEqual([]);
      expect(end.state.last).toBeNull();
      expect(end.state.matrix).toEqual(t.at(-2)!.state.matrix);
    }
    // a real change still succeeds
    const ok = simulate([{ kind: 'grant', right: 'read', obj: 'F1', to: 'D2', copyable: false }]);
    expect(ok.at(-1)!.narration.key).toBe('step.grantOk');
  });

  // Fix4 L-protection-02
  it('the delete button names the domain before the bracket', () => {
    expect(strings.en['act.delete']).toBe('Delete from {dom} (owner / control)');
    expect(strings['zh-TW']['act.delete']).toBe('從 {dom} 移除（owner／control）');
  });
});
