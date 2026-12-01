import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson, stepTo } from '../../_testRender';
import Lesson from './Lesson';

afterEach(cleanup);

describe('process-states cards', () => {
  it('a refused move rings the process card in red, not in the accent colour', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=illegal' });
    stepTo(container, 1); // dispatch on a NEW process: refused
    expect(container.querySelector('.ring-accent')).toBeNull();
    expect(container.querySelector('.ring-err')).not.toBeNull();
  });
});
