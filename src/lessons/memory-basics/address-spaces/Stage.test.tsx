import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { simulate } from './engine';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const t = (k: StringKey, p?: Record<string, string | number>) =>
  strings.en[k].replace(/\{(\w+)\}/g, (_, n) => String(p?.[n] ?? ''));

const stateFor = (base: number, limit: number) => simulate({ base, limit, ops: [] }).at(-1)!.state;

// Fix16 L-U13-03: on a phone, a P that ends at 900 put "900" on top of "1000", and a 1-byte P
// drew its letter over its neighbours
describe('address-spaces ruler', () => {
  it('a tiny P next to Q gets one "base–end" label', () => {
    const { container } = render(<Stage state={stateFor(899, 1)} t={t} />);
    expect(container.textContent).toContain('899–900');
    const ruler = [...container.querySelectorAll('span')].map((s) => s.textContent);
    expect(ruler).not.toContain('900');
  });

  it('a P too narrow for its letter leaves the letter out', () => {
    const { container } = render(<Stage state={stateFor(100, 1)} t={t} />);
    const blocks = [...container.querySelectorAll('div.absolute')].map((d) => d.textContent);
    expect(blocks).not.toContain('P');
    const wide = render(<Stage state={stateFor(300, 200)} t={t} />);
    expect(
      [...wide.container.querySelectorAll('div.absolute')].map((d) => d.textContent),
    ).toContain('P');
  });
});
