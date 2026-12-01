import { cleanup, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { simulate } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const t = (k: StringKey, p: Record<string, string | number> = {}) =>
  strings.en[k].replace(/\{(\w+)\}/g, (_, x: string) => String(p[x]));

// S-paging-01: this stage had no delta outlines, unlike paging-translation and tlb
describe('page-protection-sharing delta outlines', () => {
  it.each(PRESETS.map((p) => [p.id, p] as const))('%s: outlines what each step changed', (_, p) => {
    const trace = simulate(p.input);
    trace.forEach((step, i) => {
      const prev = i > 0 ? trace[i - 1]!.state : undefined;
      const { container } = render(
        <I18nProvider locale="en">
          <Stage input={p.input} state={step.state} prev={prev} t={t} />
        </I18nProvider>,
      );
      const outlined = container.querySelectorAll('.delta');
      if (!prev) expect(outlined).toHaveLength(0);
      const grew = prev !== undefined && step.state.results.length > prev.results.length;
      const newChip = container.querySelectorAll('li.delta.rounded.px-1\\.5');
      expect(newChip.length > 0, `${p.id} step ${i}`).toBe(grew);
      const target = (s: typeof step.state) => (s.physical !== null ? s.frame : null);
      if (prev && target(prev) !== target(step.state)) expect(outlined.length).toBeGreaterThan(0);
      cleanup();
    });
  });
});
