import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson, stepCount } from '../../_testRender';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

const cells = (container: HTMLElement) =>
  [...container.querySelectorAll('section[aria-label] td button')].map((b) => b.textContent);

describe('race-condition swimlane', () => {
  // L-synchronization-04: cells used to be mark names (lock, compute…) next to a translated 阻塞
  it('names every instruction in Chinese on the zh-TW page', () => {
    const { container } = renderLesson(Lesson, { locale: 'zh-TW', search: '?preset=mutex' });
    const labels = cells(container);
    expect(labels).toContain('阻塞');
    expect(labels).toContain('上鎖');
    for (const l of labels) expect(l).not.toMatch(/[A-Za-z]/);
  });
  it('uses the code comments’ instruction names in English', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=lost-increment' });
    const labels = cells(container);
    expect(labels).toEqual(expect.arrayContaining(['load', 'add', 'sub', 'store']));
    expect(labels).not.toContain('compute');
  });
});

// S-synchronization-01: "Show one" loaded the run at step 1 without saying so
describe('race-condition example replay', () => {
  it('says how many steps were loaded and jumps to the end on request', () => {
    const { container } = renderLesson(Lesson);
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: strings.en['panel.outcomes'] }));
    });
    act(() => {
      fireEvent.click(screen.getAllByRole('button', { name: strings.en['outcomes.try'] })[0]!);
    });
    const n = stepCount(container) - 1;
    expect(
      screen.getByText(
        `Loaded a run of ${n} actions. Press Play or step through it to see how it ends.`,
      ),
    ).toBeInTheDocument();
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Jump to the end' }));
    });
    expect(screen.queryByText(/^Loaded a /)).toBeNull();
    const scrub = container.querySelector<HTMLInputElement>('input[type="range"]')!;
    expect(scrub.value).toBe(String(n));
  });
});
