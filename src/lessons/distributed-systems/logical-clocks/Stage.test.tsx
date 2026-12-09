import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { simulate } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';

afterEach(cleanup);

// Fix16 S-U27-01 (owner decision D10 (a)): "Show vector clocks" also shows or hides the table's
// vector column, as the MDX asks the reader to tick it to see the vectors.
describe('logical-clocks vector column', () => {
  const input = PRESETS[0]!.input;
  const state = simulate(input).at(-1)!.state;
  const draw = (vectors: boolean) =>
    render(
      <I18nProvider locale="en">
        <Stage state={state} t={(k) => k} vectors={vectors} total={input.events.length} />
      </I18nProvider>,
    );
  it('is hidden until the box is ticked', () => {
    draw(false);
    expect(screen.queryByRole('columnheader', { name: 'table.vector' })).toBeNull();
    expect(screen.getAllByRole('row')[1]!.querySelectorAll('td')).toHaveLength(3);
    cleanup();
    draw(true);
    expect(screen.getByRole('columnheader', { name: 'table.vector' })).toBeTruthy();
    expect(screen.getAllByRole('row')[1]!.querySelectorAll('td')).toHaveLength(4);
  });
});
