import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { fanout, locate, type Input } from './engine';
import { InodeTreeSvg } from './InodeTreeSvg';
import { strings } from './strings';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';

afterEach(cleanup);

const t = (k: keyof (typeof strings)['en'], p: Record<string, string | number> = {}) =>
  strings.en[k].replace(/\{(\w+)\}/g, (_, x: string) => String(p[x] ?? ''));

describe('inode pointer tree', () => {
  it('the arrow from the inode slot ends on the first box of the hop chain (Fix4 M-fs-implementation-20)', () => {
    const base: Input = { blockSize: 1024, pointerSize: 4, direct: 12, offset: 0 };
    // single, double and triple indirect offsets for 1 KiB blocks and 4-byte pointers (p = 256)
    for (const block of [12 + 5, 12 + 256 + 700, 12 + 256 + 65_536 + 9]) {
      const input = { ...base, offset: block * 1024 };
      const { container } = render(
        <I18nProvider locale="en">
          <InodeTreeSvg input={input} fanout={fanout(input)} loc={locate(input)} t={t} />
        </I18nProvider>,
      );
      const arrow = [...container.querySelectorAll('line')].find(
        (l) => l.getAttribute('y1') === '58',
      )!;
      const firstBox = [...container.querySelectorAll('rect')].find(
        (r) => r.getAttribute('y') === '82',
      )!;
      expect(Number(arrow.getAttribute('x2'))).toBe(Number(firstBox.getAttribute('x')) + 54);
      cleanup();
    }
    expect(strings.en['svg.inodeBlock']).toContain('logical block');
  });

  it('pointer width is an upper bound; 13 addresses were Seventh Edition (L-fs-implementation-30/31)', () => {
    expect(strings.en['tbl.note']).toContain('The index blocks need numbers too');
    expect(contentEn).toContain('Seventh Edition UNIX (1979)');
    expect(contentEn).not.toContain('the original UNIX file system had the same structure');
    expect(contentZh).toContain('第七版 UNIX（1979）');
  });
});
