import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { useSelectionParam } from './useSelectionParam';

function setup(url: string, valid?: readonly string[], initial: string | null = null) {
  let router!: ReturnType<typeof createMemoryRouter>;
  const wrapper = ({ children }: { children: ReactNode }) => {
    router ??= createMemoryRouter([{ path: '/', element: children }], { initialEntries: [url] });
    return <RouterProvider router={router} />;
  };
  const hook = renderHook(() => useSelectionParam(valid, initial), { wrapper });
  return { hook, search: () => router.state.location.search };
}

describe('useSelectionParam', () => {
  it('reads and writes ?sel=', () => {
    const { hook, search } = setup('/?sel=b', ['a', 'b']);
    expect(hook.result.current[0]).toBe('b');
    act(() => hook.result.current[1]('a'));
    expect(search()).toBe('?sel=a');
    act(() => hook.result.current[1]((cur) => (cur === 'a' ? null : 'a')));
    expect(search()).toBe('');
  });

  it('ignores ids that are not valid', () => {
    expect(setup('/?sel=zzz', ['a']).hook.result.current[0]).toBeNull();
    expect(setup('/?sel=%3Cx%3E').hook.result.current[0]).toBeNull();
  });

  it('keeps a deliberate deselection when the default is a box', () => {
    const { hook, search } = setup('/', ['a', 'b'], 'a');
    expect(hook.result.current[0]).toBe('a');
    act(() => hook.result.current[1](null));
    expect(search()).toBe('?sel=');
    expect(setup('/?sel=', ['a', 'b'], 'a').hook.result.current[0]).toBeNull();
  });
});
