import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { simulate } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';

// Fix16 L-U22-05: levels above the current one used to be shaded whole, though one node was read.
describe('directory-implementation B+ tree stage', () => {
  it.each(PRESETS.map((p) => [p.id, p] as const))(
    '%s shades only the node read at each level passed',
    (_, p) => {
      for (const st of simulate({ n: p.n, k: p.k, method: 'btree' })) {
        const { container, unmount } = render(<Stage state={st.state} t={(k) => k} />);
        const shaded = container.querySelectorAll('ol li span.bg-accent\\/30').length;
        const current = container.querySelectorAll('ol li span.bg-accent').length;
        const f = st.state.focus;
        expect(current).toBe(f?.kind === 'node' ? 1 : 0);
        expect(shaded).toBe(f?.kind === 'node' ? f.a : st.state.path.length);
        unmount();
      }
    },
  );
});
