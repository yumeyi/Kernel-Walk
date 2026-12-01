import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';

afterEach(cleanup);

describe('mutex-spinlock panels', () => {
  // L-synchronization-08: the panel with the sliders was titled “Presets”
  it('calls the panel with the sliders and checkbox Inputs, like the other calculators', () => {
    const { container } = renderLesson(Lesson);
    const titles = [...container.querySelectorAll('aside p.label')].map((p) => p.textContent);
    expect(titles).toEqual(['Inputs']);
  });
});
