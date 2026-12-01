import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { diagramLevels, CONFIGS, simulate } from './engine';
import { Stage } from './Stage';
import { strings } from './strings';

afterEach(cleanup);

const t = (k: keyof (typeof strings)['en'], p: Record<string, string | number> = {}) =>
  strings.en[k].replace(/\{(\w+)\}/g, (_, x: string) => String(p[x] ?? ''));

const svgText = (scenario: 'huge' | 'fault', i: number) => {
  const trace = simulate(scenario);
  const { container } = render(
    <I18nProvider locale="en">
      <Stage scenario={scenario} state={trace.at(i)!.state} t={t} />
    </I18nProvider>,
  );
  return container.querySelector('svg')!.textContent ?? '';
};

describe('hierarchical-paging walk diagram', () => {
  // M-paging-02: the huge-page walk said “Level 1 of 3” and drew 3 tables before PS=1 was read
  it('shows a huge-page walk as four levels until the PD entry says PS = 1', () => {
    expect(diagramLevels(CONFIGS.huge).map((l) => l.name)).toEqual(['PML4', 'PDPT', 'PD', 'PT']);
    const trace = simulate('huge');
    for (const s of trace)
      if (s.narration.key === 'walk.index') expect(s.narration.params?.levels).toBe(4);
    expect(svgText('huge', 1)).not.toContain(strings.en['svg.skipped']);
    expect(svgText('huge', -1)).toContain(strings.en['svg.skipped']);
  });

  // L-paging-05: on a fault the PA box said “not present / + offset”; CR3 carried an unexplained #n
  it('labels a fault in the PA box as a page fault and drops the bare access count', () => {
    const text = svgText('fault', -1);
    expect(text).toContain(strings.en['svg.fault']);
    expect(text).not.toContain(strings.en['svg.plusOffset']);
    expect(text).not.toMatch(/CR3#/);
  });
});
