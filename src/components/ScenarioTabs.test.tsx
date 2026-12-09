import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ScenarioTabs } from './ScenarioTabs';

const scenarios = [
  { id: 'a', label: 'A' },
  { id: 'b', label: 'B' },
];

describe('ScenarioTabs', () => {
  it('switches to another tab', () => {
    const onChange = vi.fn();
    render(<ScenarioTabs label="Mode" value="a" onChange={onChange} scenarios={scenarios} />);
    fireEvent.click(screen.getByRole('button', { name: 'B' }));
    expect(onChange).toHaveBeenCalledWith('b');
  });

  // Preset pickers reload a preset (after its inputs were edited) with a second click.
  it('calls onChange for the tab that is already on by default', () => {
    const onChange = vi.fn();
    render(<ScenarioTabs label="Mode" value="a" onChange={onChange} scenarios={scenarios} />);
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    expect(onChange).toHaveBeenCalledWith('a');
  });

  // M-U11-01: action-log lessons reload their run on a tab change; a click on the tab that is
  // already on used to wipe the log with no way to restore it.
  it('with ignoreActive, ignores a click on the tab that is already on', () => {
    const onChange = vi.fn();
    render(
      <ScenarioTabs
        label="Mode"
        value="a"
        onChange={onChange}
        scenarios={scenarios}
        ignoreActive
      />,
    );
    const on = screen.getByRole('button', { name: 'A' });
    fireEvent.click(on);
    expect(onChange).not.toHaveBeenCalled();
    expect(on).toHaveAttribute('aria-pressed', 'true');
    expect(on).toBeEnabled();
  });
});
