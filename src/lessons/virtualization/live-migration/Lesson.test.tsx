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
  return box;
};

describe('live-migration inputs', () => {
  it('the threshold stays below memory and does not spring back when memory grows again', () => {
    renderLesson(Lesson);
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: 'Inputs' }));
    });
    type(strings.en['in.threshold'], '800');
    type(strings.en['in.memory'], '256');
    const th = screen.getByRole('slider', { name: strings.en['in.threshold'] });
    expect(th.getAttribute('aria-valuetext')).toMatch(/^255\b/);
    type(strings.en['in.memory'], '4096');
    expect(screen.getByRole('textbox', { name: strings.en['in.threshold'] })).toHaveValue('255');
  });
});
