import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderLesson } from '@/lessons/_testRender';
import Lesson from './Lesson';

const litLines = (c: HTMLElement) => c.querySelectorAll('[aria-current="step"]').length;

describe('scheduler-case-studies view', () => {
  it('deselecting a band clears the code highlight with the detail card', () => {
    const { container } = renderLesson(Lesson);
    expect(litLines(container)).toBeGreaterThan(0);
    const band = screen.getByRole('button', { name: /^Variable class/ });
    act(() => {
      fireEvent.click(band);
    });
    expect(screen.getByText(/Select a priority band/)).toBeTruthy();
    expect(litLines(container)).toBe(0);
  });

  it('hotspot names do not repeat the range', () => {
    renderLesson(Lesson);
    const names = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? '');
    expect(names).toContain('Real-time class (16–31)');
    for (const name of names) expect(name, name).not.toMatch(/\) \([\d–]+\)$/);
  });

  it('Solaris rows are keyboard-selectable and show the exact current row', () => {
    renderLesson(Lesson, { search: '?os=solaris' });
    const row20 = screen.getByRole('button', { name: 'Select priority 20' });
    act(() => {
      fireEvent.click(row20);
    });
    expect(row20.getAttribute('aria-pressed')).toBe('true');
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /Wake from I\/O sleep/ }));
    });
    // 20 -> 52, which is not a listed row: its own row (expire -> 42, sleep -> 58) is shown.
    const current = screen.getByRole('button', { name: 'Select priority 52' });
    expect(current.getAttribute('aria-pressed')).toBe('true');
    const cells = [...current.closest('tr')!.querySelectorAll('td')].map((td) => td.textContent);
    expect(cells).toEqual(['52', '40', '42', '58']);
    expect(
      screen.getByRole('button', { name: 'Select priority 50' }).getAttribute('aria-pressed'),
    ).toBe('false');
  });
});
