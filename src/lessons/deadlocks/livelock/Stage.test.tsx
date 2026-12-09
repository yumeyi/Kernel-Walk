import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { simulate } from './engine';
import { Results } from './Stage';
import { strings, type StringKey } from './strings';

const t = (k: StringKey, p: Record<string, string | number> = {}) =>
  strings.en[k].replace(/\{(\w+)\}/g, (_, x: string) => String(p[x]));

describe('livelock truncation banner', () => {
  it('does not claim the threads kept colliding once one of them has finished', () => {
    const last = simulate('random', 7).at(-1)!.state;
    expect(last.truncated).toBe(true);
    expect(last.finished.filter((f) => f !== null)).toHaveLength(1);
    const { container } = render(<Results state={last} failures={0} t={t} />);
    expect(container.textContent).not.toContain('kept colliding');
    // Fix16 L-U12-06: and it no longer says random back-off may let it finish "later"
    expect(container.textContent).toContain('T2 finished and T1 was still running');
    expect(container.textContent).toContain('this run is not a livelock');
  });
});
