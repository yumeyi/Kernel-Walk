import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { JOBS, simulate } from './engine';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const t = (k: StringKey) => strings.en[k];

describe('system-evolution legend (Fix16 L-U01-02)', () => {
  it('each swatch is drawn like the cell it names, not as a text-coloured ■', () => {
    const input = { mode: 'timeshare' as const, jobs: JOBS, quantum: 2 };
    const trace = simulate(input);
    const { container } = render(
      <I18nProvider locale="en">
        <Stage state={trace.at(-1)!.state} input={input} total={trace.length} t={t} />
      </I18nProvider>,
    );
    const legend = container.querySelector('p')!;
    expect(legend.textContent).not.toContain('■');
    const swatch = (kind: string) => legend.querySelector(`[data-swatch="${kind}"]`)!;
    expect(swatch('ready').className).toContain('bg-accent/30');
    expect(swatch('io').className).toContain('bg-warn/50');
    expect((swatch('idle') as HTMLElement).style.background).toBe('rgb(var(--muted) / 0.25)');
    expect(legend.querySelectorAll('[data-swatch="run"]')).toHaveLength(JOBS.length);
    // the labels stay muted: no accent / warn text colour
    expect(legend.querySelector('.text-accent, .text-warn')).toBeNull();
    // the cells use the same classes
    const cells = [...container.querySelectorAll('span.h-5.w-4')].map((e) => e.className);
    expect(cells.some((c) => c.includes('bg-accent/30'))).toBe(true);
    expect(cells.some((c) => c.includes('bg-warn/50'))).toBe(true);
  });
});
