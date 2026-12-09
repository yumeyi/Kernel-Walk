import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

const type = (label: string, v: string) => {
  const box = screen.getByRole('textbox', { name: label });
  act(() => {
    fireEvent.change(box, { target: { value: v } });
    fireEvent.blur(box);
  });
};

const openInputs = () => {
  const tab = screen.queryByRole('tab', { name: 'Inputs' });
  if (tab)
    act(() => {
      fireEvent.click(tab);
    });
};

const lastStep = () => {
  const last = screen.queryByRole('button', { name: /last step/i });
  if (last)
    act(() => {
      fireEvent.click(last);
    });
};

// Fix16 M-U18-01: the regular file of the many-iovecs scenario ignored O_NONBLOCK only while the
// preset was untouched; any slider (even K, which only writev uses) turned it into a socket.
describe('io-interface keeps the scenario device when an input changes', () => {
  it('many-iovecs → edit app work → non-blocking still has no EAGAIN; the badge stays', () => {
    renderLesson(Lesson, { search: '?preset=many-iovecs&mode=nonblocking' });
    openInputs();
    type(strings.en['in.appWork'], '11');
    lastStep();
    const text = document.body.textContent ?? '';
    expect(text).toContain(strings.en['dev.block']);
    expect(text).toContain('Non-blocking23 ms · 1 call · 0 EAGAIN');
    expect(text).toContain('the same as blocking I/O');
  });

  it('many-iovecs → edit K in vectored → switch to non-blocking: still a regular file', () => {
    renderLesson(Lesson, { search: '?preset=many-iovecs&mode=vectored' });
    openInputs();
    type(strings.en['in.buffers'], '5');
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: strings.en['mode.nonblocking'] }));
    });
    lastStep();
    expect(document.body.textContent).toContain(strings.en['dev.block']);
    expect(document.body.textContent).toContain('the same as blocking I/O');
  });
});
