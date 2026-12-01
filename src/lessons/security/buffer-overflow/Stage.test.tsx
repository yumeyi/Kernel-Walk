import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { simulate } from './engine';
import { Stage } from './Stage';

afterEach(cleanup);

// Fix4 L-security-03: an overwritten row got both its own tone and the error classes, so the
// saved-frame-pointer row stayed amber and the others kept their surface background.
describe('buffer-overflow stage', () => {
  it('overwritten rows use the error colours only', () => {
    const state = simulate('crash').at(-1)!.state;
    const { container } = render(<Stage state={state} t={(k) => k} input="" />);
    const rows = [...container.querySelectorAll<HTMLElement>('[role="group"] > div')];
    const corrupt = rows.filter((r) => r.textContent?.includes('stack.corrupt'));
    expect(corrupt.length).toBe(3);
    for (const r of corrupt) {
      expect(r.className).toMatch(/border-err bg-err\/10/);
      expect(r.className).not.toMatch(/border-warn|bg-warn|bg-surface|border-border/);
    }
  });
});
