import { act, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { PRESETS } from './presets';

afterEach(cleanup);

// Fix4 L-protection-09: zh prose showed the raw permission id ("做 read 操作", "DAC 允許 read")
// while the stage and the select say 讀取／寫入; only the quoted TE rule keeps policy syntax.
describe('rbac-mac narration', () => {
  it('localizes the permission in zh prose but keeps it in the quoted rule', () => {
    let sawRule = false;
    for (const p of PRESETS) {
      const { container } = renderLesson(Lesson, { locale: 'zh-TW', search: `?preset=${p.id}` });
      // the zh player labels its scrub bar in Chinese; this lesson has no other range input
      const scrub = container.querySelector<HTMLInputElement>('input[type="range"]')!;
      for (let i = 0; i <= Number(scrub.max); i++) {
        act(() => {
          fireEvent.change(scrub, { target: { value: String(i) } });
        });
        const text =
          container.querySelector('[aria-live="polite"][aria-atomic="true"]')?.textContent ?? '';
        const prose = text.replace(/「allow [^」]*」/g, '');
        expect(prose, `${p.id} step ${i}: ${text}`).not.toMatch(/\b(read|write)\b/);
        if (/「allow [^」]*:file (read|write)」/.test(text)) sawRule = true;
      }
      cleanup();
    }
    expect(sawRule).toBe(true);
  });
});

// Fix4 S-protection-01: the MLS mode is reached by its presets and by the mode tabs, and its
// narration names the levels in the reader's language.
describe('rbac-mac multilevel security mode', () => {
  const narration = (c: HTMLElement) =>
    c.querySelector('[aria-live="polite"][aria-atomic="true"]')?.textContent ?? '';
  const toEnd = (c: HTMLElement) => {
    const scrub = c.querySelector<HTMLInputElement>('input[type="range"]')!;
    act(() => {
      fireEvent.change(scrub, { target: { value: scrub.max } });
    });
  };
  it('a preset opens the MLS stage and names the levels', () => {
    const { container } = renderLesson(Lesson, { search: '?preset=blp-read-up' });
    expect(container.textContent).toContain('Levels, highest first');
    expect(narration(container)).toContain('cleared for confidential');
    toEnd(container);
    expect(narration(container)).toMatch(/^Result: DENIED/);
    cleanup();
    const zh = renderLesson(Lesson, { locale: 'zh-TW', search: '?preset=biba-write-up' });
    expect(narration(zh.container)).toContain('完整性等級為「低」');
    expect(narration(zh.container)).not.toMatch(/\d/);
  });
  it('the mode tabs switch between the two models of the lesson', () => {
    const { container } = renderLesson(Lesson);
    const mls = [...container.querySelectorAll('button')].find(
      (b) => b.textContent === 'Multilevel security (MLS)',
    )!;
    act(() => {
      fireEvent.click(mls);
    });
    expect(mls).toHaveAttribute('aria-pressed', 'true');
    expect(container.textContent).toContain('Levels, highest first');
    expect(container.textContent).not.toContain('DAC — UNIX permission bits');
  });
});
