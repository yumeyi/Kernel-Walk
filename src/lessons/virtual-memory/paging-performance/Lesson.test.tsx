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

describe('paging-performance fault budget', () => {
  it('says the rate is capped at 1 instead of printing 1000 / 500 ≈ 1', () => {
    renderLesson(Lesson);
    type(strings.en['in.ma'], '1000');
    type(strings.en['in.pft'], '1.5');
    type(strings.en['in.target'], '100');
    expect(document.body.textContent).toContain(strings.en['out.budgetCapped']);
    expect(document.body.textContent).not.toContain('per 1 accesses');
  });
});

describe('paging-performance budget at exactly one fault per access', () => {
  it('raw = 1 reads “≤ 1 per access”, not “= 1 → more than 1”', () => {
    renderLesson(Lesson);
    type(strings.en['in.ma'], '1000');
    type(strings.en['in.pft'], '2');
    type(strings.en['in.target'], '100');
    expect(document.body.textContent).toContain(strings.en['out.budgetValueOne']);
    expect(document.body.textContent).not.toContain(strings.en['out.budgetCapped']);
  });
});
