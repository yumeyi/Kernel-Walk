import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { parseOps, simulate } from './engine';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const t = (k: StringKey, p: Record<string, string | number> = {}) =>
  strings.en[k].replace(/\{(\w+)\}/g, (_, x: string) => String(p[x]));

// S-virtual-memory-11: the version a read saw was only in the narration, and nothing was outlined
describe('memory-mapped-files stage', () => {
  const trace = simulate({ ops: parseOps('map A shared, map B shared, B:W:1, A:R:1') });
  const show = (i: number) =>
    render(
      <I18nProvider locale="en">
        <Stage state={trace[i]!.state} prev={i > 0 ? trace[i - 1]!.state : undefined} t={t} />
      </I18nProvider>,
    ).container;

  it('shows the version a read observed', () => {
    const i = trace.findIndex((s) => s.narration.key === 'step.mapRead');
    expect(i).toBeGreaterThan(0);
    const { pid, p, v } = trace[i]!.narration.params as { pid: string; p: number; v: number };
    expect(show(i).textContent).toContain(t('seen.read', { pid, p, v }));
    expect(v).toBe(2); // B's write (v1 → v2) is visible to A through the shared page cache
  });

  it('outlines what the step changed, and nothing on the first step', () => {
    expect(show(0).querySelectorAll('.delta')).toHaveLength(0);
    const load = trace.findIndex((s) => s.narration.key === 'step.majorFault');
    // a major fault bumps the counter only
    const outlined = [...show(load).querySelectorAll('.delta')];
    expect(outlined.map((x) => x.tagName)).toEqual(['DD']);
    expect(outlined[0]!.textContent).toBe('1');
  });

  it('says nothing about versions on steps that neither read nor write', () => {
    const map = trace.findIndex((s) => s.narration.key.startsWith('step.map'));
    const text = show(map).textContent!;
    expect(text).not.toContain('saw version');
    expect(text).not.toContain('now holds version');
  });
});
