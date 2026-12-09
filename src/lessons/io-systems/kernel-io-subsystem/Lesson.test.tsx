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

// Fix16 L-U19-04: the device box showed the app's "-1 (EIO)" and the policy's RETRY; the
// unbuffered slot row had a title and nothing else.
describe('kernel-io-subsystem labels', () => {
  const lastStep = () =>
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /last step/i }));
    });

  it('on the EIO step the device box shows no syscall return value', () => {
    renderLesson(Lesson, { search: '?preset=permanent-eio&mode=errors' });
    lastStep();
    const box = [...document.querySelectorAll('svg text')].map((n) => n.textContent);
    expect(box).not.toContain('-1 (EIO)');
    expect(box).not.toContain('RETRY');
  });

  it('the unbuffered slot row says there is no kernel buffer', () => {
    renderLesson(Lesson, { search: '?mode=unbuffered' });
    expect(document.body.textContent).toContain(strings.en['slot.none']);
  });
});
