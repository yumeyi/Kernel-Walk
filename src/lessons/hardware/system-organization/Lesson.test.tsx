import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson, stepTo } from '../../_testRender';
import Lesson from './Lesson';

afterEach(cleanup);

const lit = (c: HTMLElement, x: string, y1: string) =>
  c.querySelector(`line[x1="${x}"][y1="${y1}"]`)!.getAttribute('stroke') === 'rgb(var(--accent))';

describe('system-organization stage links', () => {
  it('a component’s link to the bus lights only when the bus is used too', () => {
    const { container } = renderLesson(Lesson, { search: '?scenario=load' });
    stepTo(container, 2); // load.cache: CPU ↔ cache only
    expect(lit(container, '450', '56')).toBe(false); // cache ↔ bus
    stepTo(container, 4); // load.data: the line fill comes over the bus into the cache
    expect(lit(container, '450', '56')).toBe(true);
    expect(lit(container, '105', '104')).toBe(true); // memory ↔ bus
  });
  it('the controller’s bus link stays dark while the device fills its buffer', () => {
    const { container } = renderLesson(Lesson, { search: '?scenario=device' });
    stepTo(container, 3); // device.fill1: device ↔ controller only
    expect(lit(container, '300', '104')).toBe(false);
    expect(lit(container, '390', '150')).toBe(true);
  });
});
