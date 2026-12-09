import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RowDiagram, type RowItem } from './RowDiagram';

const ITEMS: RowItem[] = [
  { id: 'boot', label: 'Boot block', sub: 'Code that starts the OS' },
  { id: 'super', label: 'Superblock', indent: 1, tone: 'ok' },
];

function setNarrow(narrow: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: narrow && query.includes('max-width'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

afterEach(() => vi.unstubAllGlobals());

describe('RowDiagram', () => {
  it('draws an SVG of hotspots on wide screens', () => {
    setNarrow(false);
    const { container } = render(
      <RowDiagram items={ITEMS} selected={null} onSelect={() => {}} label="Disk layout" />,
    );
    expect(container.querySelector('svg[role="group"]')).not.toBeNull();
    expect(
      screen.getByRole('button', { name: 'Boot block — Code that starts the OS' }).tagName,
    ).toBe('g');
  });

  it('stacks HTML buttons with wrapping subtitles on phones, same names and state', async () => {
    setNarrow(true);
    const onSelect = vi.fn();
    const { container } = render(
      <RowDiagram items={ITEMS} selected="super" onSelect={onSelect} label="Disk layout" />,
    );
    expect(container.querySelector('svg')).toBeNull();
    expect(screen.getByRole('group', { name: 'Disk layout' })).toBeInTheDocument();
    const boot = screen.getByRole('button', { name: 'Boot block — Code that starts the OS' });
    expect(boot).toHaveAttribute('data-hotspot', 'boot');
    expect(boot).toHaveAttribute('aria-pressed', 'false');
    expect(boot.className).toContain('opacity-50');
    expect(screen.getByRole('button', { name: 'Superblock' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('Code that starts the OS')).toBeInTheDocument();

    fireEvent.click(boot);
    expect(onSelect).toHaveBeenLastCalledWith('boot');
    boot.focus();
    await userEvent.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  // Fix16 C2: an id that is none of the boxes (a stale ?sel=) used to dim every box.
  it.each([false, true])('an unknown selection dims nothing (narrow: %s)', (narrow) => {
    setNarrow(narrow);
    const { container } = render(
      <RowDiagram items={ITEMS} selected="bogus" onSelect={() => {}} label="Disk layout" />,
    );
    expect(container.querySelectorAll('[data-hotspot]')).toHaveLength(2);
    expect(container.querySelectorAll('.opacity-50')).toHaveLength(0);
    expect(container.querySelectorAll('[aria-pressed="true"]')).toHaveLength(0);
  });
});
