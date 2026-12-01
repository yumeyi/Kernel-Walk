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
describe('segmentation delta outlines', () => {
  it.each(PRESETS.map((p) => [p.id, p] as const))('%s: outlines what each step changed', (_, p) => {
    const trace = simulate(p.input);
    trace.forEach((step, i) => {
      const prev = i > 0 ? trace[i - 1]!.state : undefined;
      const { container } = render(
        <I18nProvider locale="en">
          <Stage input={p.input} state={step.state} prev={prev} t={t} />
        </I18nProvider>,
      );
      if (!prev) expect(container.querySelectorAll('.delta')).toHaveLength(0);
      const grew = prev !== undefined && step.state.results.length > prev.results.length;
      expect(container.querySelectorAll('li.delta').length > 0, `${p.id} step ${i}`).toBe(grew);
      // the memory strip is outlined when the physical address it marks appears or moves
      const mark = (s: typeof step.state) => (s.physical !== null ? s.physical : null);
      const strips = container.querySelectorAll('[role="img"].delta');
      if (prev && mark(prev) !== mark(step.state) && step.state.physical !== null)
        expect(strips.length).toBeGreaterThan(0);
      cleanup();
    });
  });
});
