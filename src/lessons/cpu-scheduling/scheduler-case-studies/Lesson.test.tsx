import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderLesson } from '@/lessons/_testRender';
import Lesson from './Lesson';

const litLines = (c: HTMLElement) => c.querySelectorAll('[aria-current="step"]').length;

const litText = (c: HTMLElement) =>
  [...c.querySelectorAll('[aria-current="step"]')].map((x) => x.textContent ?? '').join('\n');
const click = (name: RegExp | string) =>
  act(() => {
    fireEvent.click(screen.getByRole('button', { name }));
  });

describe('Fix16 scheduler-case-studies', () => {
  it('M-U08-04: an event that changes nothing lights the line that runs', () => {
    const { container } = renderLesson(Lesson);
    click(/^Quantum expired/); // NORMAL at its base 8
    expect(container.textContent).toContain('Base = 8 · Current = 8');
    expect(litText(container)).toContain('if (t->base < 16 && t->curr > t->base)');
    expect(litText(container)).not.toContain('t->curr--');
    cleanup();
    const rt = renderLesson(Lesson, { search: '?cls=realtime' });
    for (const ev of [/^Keyboard\/UI wait done/, /^Quantum expired/]) {
      click(ev);
      const lit = litText(rt.container);
      expect(lit).toMatch(
        ev.source.includes('Quantum') ? /t->base < 16/ : /t->base >= 16\) return/,
      );
      expect(lit).not.toContain('ready_q[p]');
    }
  });

  it('L-U08-05: a Windows event selects the band it acts on', () => {
    const { container } = renderLesson(Lesson);
    click(/^Zero-page memory thread/);
    click(/^Keyboard\/UI wait done/);
    expect(container.textContent).toContain('Base = 8 · Current = 14');
    expect(screen.getByRole('button', { name: /^Variable class/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('M-U08-01: class, relative level, band and Solaris row survive a reload', () => {
    const a = renderLesson(Lesson, { search: '?cls=high' });
    expect(a.container.textContent).toContain('Base = 13 · Current = 13');
    cleanup();
    const b = renderLesson(Lesson, { search: '?os=solaris' });
    click('Select priority 20');
    const url = b.router.state.location.search;
    expect(url).toContain('prio=20');
    cleanup();
    renderLesson(Lesson, { search: url });
    expect(screen.getByRole('button', { name: 'Select priority 20' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});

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
