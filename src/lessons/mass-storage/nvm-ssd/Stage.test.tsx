import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { parseOps, simulate } from './engine';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const t = (k: StringKey) => strings.en[k];

// Fix16 C11: the legend drew a solid text-ok ■ for cells that are a light bg-ok/20 with a border
describe('nvm-ssd legend', () => {
  it('draws each swatch with the classes of the cells it names', () => {
    const st = simulate({ wear: true, ops: parseOps('w0 w0') }).at(-1)!.state;
    const { container } = render(<Stage state={st} t={t} />);
    const legend = [...container.querySelectorAll('p')].find((p) =>
      p.textContent?.includes(strings.en['legend.valid']),
    )!;
    expect(legend.textContent).not.toContain('■');
    const swatches = [...legend.querySelectorAll('span[aria-hidden]')].map((s) => s.className);
    expect(swatches.some((c) => c.includes('bg-ok/20') && c.includes('border-ok'))).toBe(true);
    expect(swatches.some((c) => c.includes('bg-warn/20') && c.includes('border-warn'))).toBe(true);
    // and a cell on the map uses the same classes
    expect(container.querySelector('.bg-ok\\/20.border-ok:not([aria-hidden])')).not.toBeNull();
  });
});
