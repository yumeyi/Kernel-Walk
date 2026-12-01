import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderLesson } from '@/lessons/_testRender';
import Lesson from './Lesson';

describe('pipes view', () => {
  it('zh translates role names but keeps program names', () => {
    renderLesson(Lesson, { locale: 'zh-TW', search: '?scenario=leak' });
    expect(screen.getByRole('region', { name: '父行程' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'parent' })).toBeNull();
  });

  it('program names stay as they are', () => {
    renderLesson(Lesson, { locale: 'zh-TW', search: '?scenario=shell' });
    expect(screen.getByRole('region', { name: 'shell' })).toBeTruthy();
  });
});
