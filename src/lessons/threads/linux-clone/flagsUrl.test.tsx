import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderLesson } from '@/lessons/_testRender';
import LinuxClone from './Lesson';
import { CLONE_FLAGS, decodeFlags, encodeFlags, type CloneFlags } from './model';

afterEach(cleanup);

const flagButton = (cName: string) =>
  screen
    .getAllByRole('button')
    .find((b) => b.getAttribute('aria-pressed') !== null && b.textContent?.startsWith(cName))!;

describe('linux-clone custom flags in the URL (S-threads-01)', () => {
  it('encodes every combination one way and decodes it back', () => {
    for (let m = 0; m < 1 << CLONE_FLAGS.length; m++) {
      const flags = Object.fromEntries(
        CLONE_FLAGS.map((k, i) => [k, (m & (1 << i)) !== 0]),
      ) as CloneFlags;
      expect(decodeFlags(encodeFlags(flags))).toEqual(flags);
    }
    expect(encodeFlags({ vm: false, fs: false, files: false, sighand: false, thread: false })).toBe(
      'none',
    );
    for (const bad of ['', 'files,vm', 'vm,vm', 'vm,bogus', 'none,vm']) {
      expect(decodeFlags(bad), bad).toBeNull();
    }
  });

  it('a hand-picked combination goes into ?flags= and survives a reload; a preset clears it', () => {
    const { router, unmount } = renderLesson(LinuxClone);
    act(() => {
      fireEvent.click(flagButton('CLONE_VM'));
    });
    act(() => {
      fireEvent.click(flagButton('CLONE_FS'));
    });
    expect(router.state.location.search).toBe('?flags=vm%2Cfs');
    unmount();

    const again = renderLesson(LinuxClone, { search: '?flags=vm,fs' });
    expect(flagButton('CLONE_VM').getAttribute('aria-pressed')).toBe('true');
    expect(flagButton('CLONE_FS').getAttribute('aria-pressed')).toBe('true');
    expect(flagButton('CLONE_FILES').getAttribute('aria-pressed')).toBe('false');
    // turning CLONE_FS off again gives the CLONE_VM-only preset: the URL names the preset instead
    act(() => {
      fireEvent.click(flagButton('CLONE_FS'));
    });
    expect(again.router.state.location.search).not.toContain('flags=');
    expect(again.router.state.location.search).toContain('preset=');
  });

  it('Fix16 L-U05-08: ?flags= that contradicts ?preset= leaves only what is shown in the URL', async () => {
    const a = renderLesson(LinuxClone, { search: '?preset=pthread&flags=none' });
    await waitFor(() => expect(a.router.state.location.search).not.toContain('flags='));
    expect(a.router.state.location.search).not.toContain('pthread');
    cleanup();
    const b = renderLesson(LinuxClone, { search: '?preset=pthread&flags=fs' });
    await waitFor(() => expect(b.router.state.location.search).toBe('?flags=fs'));
  });

  it('Fix16 L-U05-08: a rejected combination creates no child task, header and label alike', () => {
    for (const search of ['?preset=invalid-thread', '?flags=sighand']) {
      const { container } = renderLesson(LinuxClone, { search });
      const tgid = container.querySelector('[data-hotspot="tgid"]')!;
      expect(tgid.textContent, search).toContain('not created · EINVAL');
      expect(tgid.textContent, search).not.toContain('TID 101');
      expect(tgid.getAttribute('aria-label'), search).toContain('not created · EINVAL');
      cleanup();
    }
  });

  it('an unknown ?flags= value is dropped', () => {
    const { router } = renderLesson(LinuxClone, { search: '?flags=bogus' });
    expect(router.state.location.search).toBe('');
    expect(flagButton('CLONE_VM').getAttribute('aria-pressed')).toBe('false');
  });
});
