import { describe, expect, it } from 'vitest';
import { code, codeMls } from './code';
import { dacCheck, mlsCheck, rbacCheck, simulate, simulateMls, teCheck } from './engine';
import { LEVELS, MLS_MODELS, OBJS, PERMS, PROCS } from './model';
import { PRESETS } from './presets';
import { strings } from './strings';
import { unusedMarks } from '../../_testMarks';

const final = (proc: string, obj: string, perm: 'read' | 'write') =>
  simulate({ proc, obj, perm }).at(-1)!.state;

describe('DAC, RBAC and type enforcement', () => {
  it('a normal request passes all three layers', () => {
    const s = final('httpd', 'index', 'read');
    expect(s.dac?.verdict).toBe('allow');
    expect(s.rbac?.verdict).toBe('allow');
    expect(s.te?.verdict).toBe('allow');
    expect(s.final).toBe('allow');
  });

  it('a compromised root web server passes DAC but type enforcement still denies /etc/shadow', () => {
    const s = final('httpd-root', 'shadow', 'read');
    expect(s.dac).toEqual({ verdict: 'allow', via: 'root' });
    expect(s.te?.verdict).toBe('deny');
    expect(s.final).toBe('deny');
    expect(
      simulate({ proc: 'httpd-root', obj: 'shadow', perm: 'read' }).at(-1)!.narration.params!.by,
    ).toBe('MAC');
  });

  it('role assignment denies an unauthorized role even though the domain would be allowed', () => {
    const s = final('sneaky', 'shadow', 'read');
    expect(s.rbac).toEqual({ verdict: 'deny', why: 'role' });
    expect(s.te?.verdict).toBe('allow');
    expect(s.final).toBe('deny');
    expect(rbacCheck('staff_u', 'sysadm_r', 'staff_t').why).toBe('domain');
    expect(rbacCheck('staff_u', 'sysadm_r', 'sysadm_t').verdict).toBe('allow');
  });

  it('the layers are independent: TE can allow while the file mode denies', () => {
    const s = final('httpd', 'weblog', 'write');
    expect(s.te?.verdict).toBe('allow');
    expect(s.dac?.verdict).toBe('deny');
    expect(s.final).toBe('deny');
  });

  it('DAC arithmetic: owner, other and root', () => {
    expect(dacCheck(1000, 1000, '0600', 'write')).toEqual({ verdict: 'allow', via: 'owner' });
    expect(dacCheck(1001, 1000, '0600', 'read')).toEqual({ verdict: 'deny', via: 'other' });
    expect(dacCheck(1001, 0, '0644', 'read').verdict).toBe('allow');
    expect(dacCheck(1001, 0, '0644', 'write').verdict).toBe('deny');
    expect(dacCheck(0, 0, '0000', 'write').verdict).toBe('allow');
    expect(teCheck('httpd_t', 'shadow_t', 'read').rule).toBe(false);
  });

  it('every process × file × permission combination is well formed and never throws', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PROCS)
      for (const o of OBJS)
        for (const perm of PERMS) {
          const t = simulate({ proc: p.id, obj: o.id, perm });
          expect(t).toHaveLength(5);
          const f = t.at(-1)!.state;
          const allYes =
            f.dac?.verdict === 'allow' && f.rbac?.verdict === 'allow' && f.te?.verdict === 'allow';
          expect(f.final).toBe(allYes ? 'allow' : 'deny');
          for (const step of t) {
            expect(keys.has(step.narration.key)).toBe(true);
            for (const m of step.marks ?? [])
              expect(code.marks[m], `${p.id}/${o.id}/${perm}:${m}`).toBeDefined();
          }
        }
    expect(simulate({ proc: 'nope', obj: 'nope', perm: 'read' })).toHaveLength(5);
  });

  it('every preset runs', () => {
    for (const p of PRESETS)
      expect((p.mode === 'te' ? simulate(p.input) : simulateMls(p.input)).length).toBeGreaterThan(
        1,
      );
  });
});

// Fix4 S-protection-01: the lesson text introduced Bell–LaPadula and Biba, but the simulator
// covered only type enforcement. MLS mode: levels × read/write under both models.
describe('multilevel security', () => {
  const end = (model: 'blp' | 'biba', subj: number, obj: number, perm: 'read' | 'write') =>
    simulateMls({ model, subj, obj, perm }).at(-1)!;

  it('Bell–LaPadula: no read up, no write down', () => {
    expect(end('blp', 1, 2, 'read').state.final).toBe('deny');
    expect(end('blp', 2, 1, 'read').state.final).toBe('allow');
    expect(end('blp', 2, 2, 'read').state.final).toBe('allow');
    expect(end('blp', 3, 0, 'write').state.final).toBe('deny');
    expect(end('blp', 2, 2, 'write').state.final).toBe('allow');
    // the original *-property allows a blind write up
    const up = end('blp', 1, 3, 'write');
    expect(up.state.final).toBe('allow');
    expect(up.narration.key).toBe('mls.final.blindWrite');
  });

  it('Biba is the mirror image: no read down, no write up', () => {
    expect(end('biba', 2, 0, 'read').state.final).toBe('deny');
    expect(end('biba', 0, 2, 'read').state.final).toBe('allow');
    expect(end('biba', 0, 3, 'write').state.final).toBe('deny');
    expect(end('biba', 3, 0, 'write').state.final).toBe('allow');
    for (let s = 0; s < LEVELS; s++)
      for (let o = 0; o < LEVELS; o++)
        for (const perm of PERMS) {
          // swapping the two levels turns one model into the other
          expect(mlsCheck('biba', s, o, perm)).toBe(mlsCheck('blp', o, s, perm));
          // at the same level everything is allowed
          if (s === o) expect(mlsCheck('blp', s, o, perm)).toBe('allow');
        }
  });

  it('every model × level × level × permission is well formed and highlights its rule', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const model of MLS_MODELS)
      for (let subj = 0; subj < LEVELS; subj++)
        for (let obj = 0; obj < LEVELS; obj++)
          for (const perm of PERMS) {
            const t = simulateMls({ model, subj, obj, perm });
            expect(t).toHaveLength(4);
            expect(t[2]!.marks).toEqual([`${model}-${perm}`]);
            expect(t.at(-1)!.state.final).toBe(t[2]!.state.rule);
            for (const step of t) {
              expect(keys.has(step.narration.key), step.narration.key).toBe(true);
              for (const m of step.marks ?? []) expect(codeMls.marks[m]).toBeDefined();
            }
          }
    // out-of-range levels are clamped instead of throwing
    const odd = simulateMls({ model: 'blp', subj: 99, obj: -4, perm: 'read' });
    expect(odd.at(-1)!.state).toMatchObject({ subj: LEVELS - 1, obj: 0, final: 'allow' });
  });

  it('MLS presets show each rule, and every MLS code mark is reached by a preset', () => {
    const mls = PRESETS.filter((p) => p.mode === 'mls');
    const o = Object.fromEntries(mls.map((p) => [p.id, simulateMls(p.input).at(-1)!.state.final]));
    expect(o).toEqual({
      'blp-read-up': 'deny',
      'blp-write-down': 'deny',
      'blp-write-up': 'allow',
      'biba-write-up': 'deny',
      'biba-read-down': 'deny',
    });
    expect(
      unusedMarks(
        codeMls,
        mls.map((p) => simulateMls(p.input)),
      ),
    ).toEqual([]);
  });
});
