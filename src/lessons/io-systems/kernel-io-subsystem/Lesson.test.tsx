import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import en from '@/i18n/en.json';
import { strings } from './strings';

afterEach(cleanup);

describe('kernel-io-subsystem inputs', () => {
  it('the errors mode shows no device-time slider: it shows no time (Fix4 L-io-systems-36)', () => {
    renderLesson(Lesson, { search: '?mode=errors' });
    act(() => {
      fireEvent.click(screen.getByRole('tab', { name: en['panel.inputs'] }));
    });
    expect(screen.queryAllByLabelText(strings.en['in.deviceTime'])).toHaveLength(0);
    expect(screen.getAllByLabelText(strings.en['in.maxRetries']).length).toBeGreaterThan(0);
  });
});
