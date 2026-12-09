import { describe, expect, it } from 'vitest';
import { code } from './code';
import { LIMITS, master, simulate, view, type Action, type Mode } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const a = (kind: Action['kind'], user: 'A' | 'B'): Action => ({ kind, user });
const run = (acts: Action[], mode: Mode) => simulate(acts, mode).at(-1)!;

describe('consistency semantics', () => {
  it('UNIX: a write is seen immediately by every open handle', () => {
    const s = run([a('open', 'A'), a('open', 'B'), a('write', 'A')], 'unix').state;
    expect(view(s, 'B')).toEqual(['base', 'A1']);
    expect(
      run([a('open', 'A'), a('open', 'B'), a('write', 'A'), a('read', 'B')], 'unix').narration.key,
    ).toBe('step.read');
  });

  it('session: changes appear only after the writer closes and the reader reopens', () => {
    const base = [a('open', 'A'), a('open', 'B'), a('write', 'A'), a('close', 'A')];
    expect(run([...base, a('read', 'B')], 'session').narration.key).toBe('step.readStale');
    const re = run([...base, a('close', 'B'), a('open', 'B'), a('read', 'B')], 'session');
    expect(re.narration.key).toBe('step.read');
    expect(view(re.state, 'B')).toEqual(['base', 'A1']);
  });

  it('session: last close wins and the other update is reported as lost', () => {
    const t = run(
      [
        a('open', 'A'),
        a('open', 'B'),
        a('write', 'A'),
        a('write', 'B'),
        a('close', 'A'),
        a('close', 'B'),
      ],
      'session',
    );
    expect(t.narration.key).toBe('close.sessionLost');
    expect(t.state.lost).toEqual(['A1']);
    expect(master(t.state)).toEqual(['base', 'B1']);
  });

  it('session: closing an unchanged copy does not overwrite anything', () => {
    const t = run(
      [a('open', 'A'), a('open', 'B'), a('write', 'A'), a('close', 'A'), a('close', 'B')],
      'session',
    );
    expect(t.narration.key).toBe('close.sessionClean');
    expect(master(t.state)).toEqual(['base', 'A1']);
  });

  it('immutable: readers keep their version; concurrent publishers lose updates', () => {
    const s = run([a('open', 'B'), a('open', 'A'), a('write', 'A'), a('read', 'B')], 'immutable');
    expect(s.state.seen!.tokens).toEqual(['base']);
    expect(s.state.versions).toHaveLength(2);
    const lost = run(
      [a('open', 'A'), a('open', 'B'), a('write', 'A'), a('write', 'B')],
      'immutable',
    );
    expect(lost.narration.key).toBe('write.immutableLost');
    expect(lost.state.lost).toEqual(['A1']);
  });

  it('rejects actions on closed or already-open handles and respects LIMITS', () => {
    expect(run([a('read', 'A')], 'unix').narration.key).toBe('step.notOpen');
    expect(run([a('open', 'A'), a('open', 'A')], 'unix').narration.key).toBe('step.alreadyOpen');
    const junk: Action[] = Array.from({ length: 300 }, (_, i) =>
      a((['open', 'write', 'close', 'read'] as const)[i % 4]!, i % 2 ? 'A' : 'B'),
    );
    for (const m of ['unix', 'session', 'immutable'] as const)
      expect(simulate(junk, m)).toHaveLength(LIMITS.maxActions + 1);
  });

  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.actions, p.mode)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });

  it('each mode closes with its own narration (S-fs-interface-12)', () => {
    const close = (m: Mode) => run([a('open', 'A'), a('close', 'A')], m).narration.key;
    expect(close('unix')).toBe('close.unix');
    expect(close('immutable')).toBe('close.immutable');
    expect(close('session')).toBe('close.sessionClean');
    // every close.* string is one some mode can send
    const sent = new Set(['close.unix', 'close.immutable', 'close.sessionClean']);
    sent.add('close.sessionWrite').add('close.sessionLost');
    expect(Object.keys(strings.en).filter((k) => k.startsWith('close.'))).toEqual(
      expect.arrayContaining([...sent]),
    );
    expect(Object.keys(strings.en).filter((k) => k.startsWith('close.')).length).toBe(sent.size);
  });

  it('Fix16 L-U20-04: the initial content token does not look like a version number', () => {
    const first = simulate([a('open', 'A')], 'immutable').at(-1)!.state;
    expect(master(first)).toEqual(['base']);
    for (const m of ['unix', 'session', 'immutable'] as const)
      for (const p of PRESETS)
        for (const st of simulate(p.actions, m))
          expect(master(st.state).some((tok) => /^v\d/.test(tok))).toBe(false);
  });
});
