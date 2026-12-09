import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderLesson } from '../../_testRender';
import FsStructures from './Lesson';

describe('fs-structures selection', () => {
  // Fix16 L-U22-04: a box of another view used to stay highlighted in the code panel.
  it('a ?sel= of another view lights no code line and leaves the URL', async () => {
    const { container, router } = renderLesson(FsStructures, {
      search: '?view=layers&sel=superblock',
    });
    fireEvent.click(screen.getByRole('tab', { name: 'Code' }));
    expect(container.querySelectorAll('[data-line][aria-current="step"]')).toHaveLength(0);
    await waitFor(() => expect(router.state.location.search).toBe('?view=layers'));
  });

  it('a box of the view on screen still lights its code', () => {
    const { container } = renderLesson(FsStructures, { search: '?view=disk&sel=superblock' });
    fireEvent.click(screen.getByRole('tab', { name: 'Code' }));
    expect(container.querySelectorAll('[data-line][aria-current="step"]').length).toBeGreaterThan(
      0,
    );
  });
});
