import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { normalize, simulate } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const t = (k: StringKey, p?: Record<string, string | number>) =>
  strings.en[k].replace(/\{(\w+)\}/g, (_, n) => String(p?.[n] ?? ''));

// Fix16 M-U14-01: the range step drew a red "page table[p] → … → trap" box while the narration
// says the trap comes before the page table is read
describe('paging-translation flow on an out-of-range address', () => {
  it('marks the logical address and leaves the page table unreached', () => {
    const input = normalize(PRESETS.find((p) => p.id === 'faults')!.input);
    const trace = simulate(input);
    const i = trace.findIndex((s) => s.state.stage === 'range');
    expect(i).toBeGreaterThan(0);
    const { container } = render(
      <I18nProvider locale="en">
        <Stage input={input} state={trace[i]!.state} prev={trace[i - 1]!.state} t={t} />
      </I18nProvider>,
    );
    const flow = container.querySelector('[role="group"]')!;
    expect(flow.textContent).toContain(`${trace[i]!.state.address} ≥ 2^${input.logicalBits}`);
    const lookup = [...flow.querySelectorAll('span')].find((s) =>
      s.textContent?.startsWith('page table['),
    )!.parentElement!;
    expect(lookup.className).not.toContain('border-err');
    expect(lookup.textContent).toContain(strings.en['flow.pending']);
  });
});
