import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FormulaView } from './FormulaView';

describe('FormulaView', () => {
  it('defaults to "=" and supports custom or empty operators', () => {
    render(
      <FormulaView
        caption="Budget"
        lines={[
          { lhs: 'p', op: '≤', rhs: 'ma / (pft − ma)' },
          { rhs: '0.001' },
          { lhs: 'note', op: '', rhs: 'always ok', result: true },
        ]}
      />,
    );
    expect(screen.getByText('Budget')).toBeInTheDocument();
    expect(screen.getByText('≤')).toBeInTheDocument();
    expect(screen.getByText('=')).toBeInTheDocument();
    expect(screen.getByText('always ok')).toBeInTheDocument();
    // Must never render "= <" or "= ≤" on the same row.
    expect(screen.queryByText(/=\s*[≤<]/)).not.toBeInTheDocument();
  });
});
