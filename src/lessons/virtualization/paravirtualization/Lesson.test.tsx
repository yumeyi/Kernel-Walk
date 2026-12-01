import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';

afterEach(cleanup);

// Fix4 L-virtualization-05: the mechanisms' second column was titled "How it works", but it holds
// uses and examples (how it works is in the first column).
describe('paravirtualization explorer columns', () => {
  it('mechanism boxes title their second column Examples', () => {
    const { container } = renderLesson(Lesson, { search: '?view=mechanisms&sel=hypercall' });
    const titles = [...container.querySelectorAll('dt')].map((d) => d.textContent);
    expect(titles).toEqual(['What it is', 'Examples', 'Why it helps']);
  });
});
