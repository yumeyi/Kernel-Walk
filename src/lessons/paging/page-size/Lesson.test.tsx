import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { strings } from './strings';

afterEach(cleanup);

describe('page-size symbols', () => {
  it('the page-size input uses n like the formulas and the lesson text', () => {
    expect(strings.en['in.shift']).toContain('2^n');
    expect(strings['zh-TW']['in.shift']).toContain('2^n');
    const { container } = renderLesson(Lesson);
    expect(container.textContent).toContain('(m − n) + n');
  });

  // L-paging-06: a page larger than the process still had the label “average waste P/2”
  it('labels the one-page overhead without the P/2 average', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=huge-small' });
    expect(container.textContent).toContain(strings.en['out.overheadOne']);
    expect(container.textContent).not.toContain(strings.en['out.overhead']);
  });

  // L-paging-07: 2^36 pages were written out digit by digit in the table formula
  it('writes huge counts as powers of two everywhere', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=x86-64' });
    expect(container.textContent).not.toContain((2 ** 36).toLocaleString('en'));
    expect(container.textContent).toContain('2^36 × 8 B');
  });

  // L-paging-08: the bit sliders said “32 bit” on the zh-TW page
  it('writes the slider unit in the page language', () => {
    const { container } = renderLesson(Lesson, { locale: 'zh-TW' });
    expect(container.textContent).toContain('位元');
    expect(container.textContent).not.toMatch(/\bbit\b/);
  });

  // Fix16 L-U14-01, L-U14-02, S-U14-02
  it('the chart legend covers the one-page case; the share uses zh brackets and a multiple when huge', () => {
    for (const loc of ['en', 'zh-TW'] as const) {
      expect(strings[loc]['chart.table']).toMatch(/s·e\/P.*e/);
      expect(strings[loc]['chart.waste']).toMatch(/P\/2.*P − s/);
      expect(strings[loc]['chart.title']).not.toMatch(/Average|平均/);
    }
    const zh = renderLesson(Lesson, { search: '?preset=huge-small', locale: 'zh-TW' });
    expect(zh.container.textContent).toContain('1,023.94 MB（約為行程的 16,383 倍）');
    expect(zh.container.textContent).not.toContain('%)');
    cleanup();
    const en = renderLesson(Lesson);
    expect(en.container.textContent).toMatch(/ \([\d.]+%\)/);
  });
});
