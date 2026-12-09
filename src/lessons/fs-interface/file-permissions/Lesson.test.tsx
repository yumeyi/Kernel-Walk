import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { renderLesson } from '../../_testRender';
import FilePermissions from './Lesson';

describe('file-permissions umask box', () => {
  it('marks a value above 0777 as not applied (L-fs-interface-36)', () => {
    render(
      <I18nProvider locale="en">
        <MemoryRouter>
          <FilePermissions />
        </MemoryRouter>
      </I18nProvider>,
    );
    const box = screen.getByLabelText('umask (octal, 0000–0777)', { selector: 'input' });
    fireEvent.change(box, { target: { value: '1022' } });
    expect(box).toHaveAttribute('aria-invalid', 'true');
    fireEvent.change(box, { target: { value: '0027' } });
    expect(box).not.toHaveAttribute('aria-invalid');
  });

  it('Fix16 L-U21-04: the octal mode box marks text it does not apply, too', () => {
    render(
      <I18nProvider locale="en">
        <MemoryRouter>
          <FilePermissions />
        </MemoryRouter>
      </I18nProvider>,
    );
    const box = screen.getByLabelText('Octal mode', { selector: 'input' });
    for (const bad of ['8', '17777', '-', '6.4']) {
      fireEvent.change(box, { target: { value: bad } });
      expect(box, bad).toHaveAttribute('aria-invalid', 'true');
    }
    fireEvent.change(box, { target: { value: '644' } });
    expect(box).not.toHaveAttribute('aria-invalid');
    fireEvent.change(box, { target: { value: '8' } });
    fireEvent.blur(box);
    expect(box).not.toHaveAttribute('aria-invalid');
  });
});

describe('file-permissions formula', () => {
  it('substitutes the special bits like the rwx digits (S-fs-interface-11)', () => {
    const text = (search: string, locale: 'en' | 'zh-TW' = 'en') => {
      const r = renderLesson(FilePermissions, { search, locale });
      const s = r.container.textContent ?? '';
      r.unmount();
      return s;
    };
    expect(text('?preset=tmp')).toContain('Special bits=--t: 0 + 0 + 1 = 1');
    expect(text('?preset=setuid')).toContain('Special bits=s--: 4 + 0 + 0 = 4');
    expect(text('?preset=private')).toContain('Special bits=---: 0 + 0 + 0 = 0');
    expect(text('?preset=tmp', 'zh-TW')).toContain('特殊位元=--t：0 + 0 + 1 = 1');
  });
});
