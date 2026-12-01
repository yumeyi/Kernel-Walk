import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson, stepCount, stepTo } from '../../_testRender';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

describe('api-vs-syscall strace list', () => {
  it('the summary step no longer highlights the last system call', () => {
    const { container } = renderLesson(Lesson);
    const n = stepCount(container);
    stepTo(container, n - 2);
    const list = () => screen.getByRole('region', { name: strings.en['strace.title'] });
    expect(list().querySelector('.bg-accent\\/15')).not.toBeNull();
    stepTo(container, n - 1);
    expect(list().querySelector('.bg-accent\\/15')).toBeNull();
  });
});
