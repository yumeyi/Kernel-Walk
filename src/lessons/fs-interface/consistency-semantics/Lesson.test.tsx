import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';

afterEach(cleanup);

describe('consistency-semantics', () => {
  it('the user picker group has a name without a dangling blank (Fix4 L-fs-interface-13)', () => {
    renderLesson(Lesson);
    expect(screen.getByRole('group', { name: 'User' }).getAttribute('aria-label')).toBe('User');
    renderLesson(Lesson, { locale: 'zh-TW' });
    expect(screen.getByRole('group', { name: '使用者' }).getAttribute('aria-label')).toBe('使用者');
  });
});
