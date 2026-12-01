import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { usePageMeta } from './usePageMeta';

const content = (sel: string) => document.head.querySelector(sel)?.getAttribute('content');

describe('usePageMeta', () => {
  it('sets title, description and Open Graph tags, updating in place on change', () => {
    const { rerender } = renderHook(({ t, d }) => usePageMeta(t, d), {
      initialProps: { t: 'A · Kernel Walk', d: 'first' },
    });
    expect(document.title).toBe('A · Kernel Walk');
    expect(content('meta[name="description"]')).toBe('first');
    expect(content('meta[property="og:title"]')).toBe('A · Kernel Walk');
    rerender({ t: 'B · Kernel Walk', d: 'second' });
    expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1);
    expect(content('meta[property="og:description"]')).toBe('second');
  });
});
