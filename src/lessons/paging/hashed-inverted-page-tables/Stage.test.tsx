import { cleanup, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { MODES, simulate } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const t = (k: StringKey, p: Record<string, string | number> = {}) =>
  strings.en[k].replace(/\{(\w+)\}/g, (_, x: string) => String(p[x]));

// S-paging-01: this stage had no delta outlines, unlike paging-translation and tlb
describe('hashed-inverted-page-tables delta outlines', () => {
  const cases = PRESETS.flatMap((p) => MODES.map((m) => [`${p.id}/${m}`, p, m] as const));
  it.each(cases)('%s: outlines new probes and results', (_, p, mode) => {
    const trace = simulate(p.machine, mode);
    trace.forEach((step, i) => {
      const prev = i > 0 ? trace[i - 1]!.state : undefined;
      const { container } = render(
        <I18nProvider locale="en">
          <Stage machine={p.machine} mode={mode} state={step.state} prev={prev} t={t} />
        </I18nProvider>,
      );
      if (!prev) expect(container.querySelectorAll('.delta')).toHaveLength(0);
      const grew = prev !== undefined && step.state.results.length > prev.results.length;
      expect(container.querySelectorAll('li.delta.rounded.px-1\\.5').length > 0).toBe(grew);
      // a frame probed for the first time on this step is outlined in the table
      const fresh = step.state.probed.filter((f) => prev && !prev.probed.includes(f));
      const rows = [...container.querySelectorAll('tbody tr')];
      for (const f of fresh)
        expect(rows[f]!.classList.contains('delta'), `step ${i} F${f}`).toBe(true);
      cleanup();
    });
  });
});
