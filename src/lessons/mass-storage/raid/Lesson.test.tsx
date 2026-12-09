import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import Lesson from './Lesson';
import { PRESETS } from './presets';
import { strings } from './strings';

afterEach(cleanup);

const click = (name: string) =>
  act(() => {
    fireEvent.click(screen.getByRole('button', { name }));
  });

// Fix16 L-U17-03: switching to a smaller array rewrote the preset's operations for good
describe('raid keeps the scenario across level changes', () => {
  it('raid5-write → RAID 1 says what is clamped; back to RAID 5 restores w4=10 r4 on 4 disks', () => {
    const { router } = renderLesson(Lesson, { search: '?preset=raid5-write' });
    click(strings.en['level.raid1']);
    expect(document.body.textContent).toContain(strings.en['in.clamped']);
    click(strings.en['level.raid5']);
    expect(document.body.textContent).not.toContain(strings.en['in.clamped']);
    const preset = PRESETS.find((p) => p.id === 'raid5-write')!;
    expect(screen.getByRole('button', { name: preset.label.en })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(router.state.location.search).toContain('disks=4');
    expect((screen.getByLabelText(/operations/i) as HTMLInputElement).value).toBe('w4=10 r4');
  });
});
