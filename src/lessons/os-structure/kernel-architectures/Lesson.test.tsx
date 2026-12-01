import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';

afterEach(cleanup);

describe('kernel-architectures trust note', () => {
  it('uses the singular for the microkernel’s single kernel component', () => {
    const { container } = renderLesson(Lesson, { search: '?arch=micro' });
    expect(container.textContent).toContain('1 component runs in kernel mode');
    expect(container.textContent).not.toContain('(s)');
  });
});
