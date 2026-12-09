import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';

describe('storage-hierarchy latency ladder (Fix16 L-U01-06, D6 (a))', () => {
  it.each([
    ['en', 'Latency ladder', 'Network (not a storage level)', 'Hard disk'],
    ['zh-TW', '延遲階梯', '網路（不是儲存層級）', '硬碟'],
  ] as const)(
    '%s: a group row separates the network round trips from the storage levels',
    (locale, tab, group, hdd) => {
      const { container } = renderLesson(Lesson, { locale });
      act(() => {
        fireEvent.click(screen.getByRole('tab', { name: tab }));
      });
      const rows = [...container.querySelectorAll('tbody tr')].map((r) => r.textContent ?? '');
      const g = rows.indexOf(group);
      expect(g).toBeGreaterThan(0);
      expect(rows[g - 1]).toContain(hdd);
      // the two network round trips follow the group row
      expect(rows.slice(g + 1)).toHaveLength(2);
    },
  );
});
