import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import en from '@/i18n/en.json';
import { strings } from './strings';

afterEach(cleanup);

describe('disk-scheduling units', () => {
  it('a total of 1 reads “1 cylinder” in the compare header and metrics', () => {
    renderLesson(Lesson);
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: en['panel.inputs'] }));
    });
    const head = screen.getByLabelText(strings.en['in.head']);
    act(() => {
      fireEvent.change(head, { target: { value: '10' } });
      fireEvent.blur(head);
    });
    const req = screen.getByLabelText(strings.en['in.requests']);
    act(() => {
      fireEvent.change(req, { target: { value: '11' } });
      fireEvent.blur(req);
    });
    act(() => {
      fireEvent.change(screen.getByLabelText(en['vs.label']), { target: { value: 'fcfs' } });
    });
    for (let i = 0; i < 5; i++)
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: en['player.next'] }));
      });
    const text = document.body.textContent ?? '';
    expect(text).toContain(': 1 cylinder');
    expect(text).not.toContain('1 cylinders');
  });

  it('says so when values are moved into the disk (Fix4 L-mass-storage-07)', () => {
    renderLesson(Lesson);
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: en['panel.inputs'] }));
    });
    const note = strings.en['in.clamped'].replace('{max}', '49');
    const cyl = screen.getByLabelText(strings.en['in.cylinders']);
    act(() => {
      fireEvent.change(cyl, { target: { value: '50' } });
      fireEvent.blur(cyl);
    });
    expect(document.body.textContent).toContain(note);
    const req = screen.getByLabelText(strings.en['in.requests']);
    act(() => {
      fireEvent.change(req, { target: { value: '10, 20' } });
      fireEvent.blur(req);
    });
    expect(document.body.textContent).not.toContain(note);
    act(() => {
      fireEvent.change(req, { target: { value: '500, -3, 10' } });
      fireEvent.blur(req);
    });
    expect(document.body.textContent).toContain(note);
  });
});

// Fix16 S-U17-07: the sweep after C-SCAN/C-LOOK's return jump keeps its direction
describe('disk-scheduling event markers', () => {
  it('no direction-change marker right after a circular return jump', () => {
    for (const algo of ['cscan', 'clook']) {
      renderLesson(Lesson, { search: `?preset=textbook&algo=${algo}` });
      const titles = [...document.querySelectorAll('[title]')].map((e) => e.getAttribute('title'));
      expect(titles).not.toContain('199 → 176');
      expect(titles).not.toContain('176 → 151');
      cleanup();
    }
  });
});
