import { act, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, MemoryRouter, RouterProvider, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import MessagePassingLesson from '@/lessons/ipc/message-passing/Lesson';
import VmConsiderationsLesson from '@/lessons/virtual-memory/vm-considerations/Lesson';
import { useLessonParam } from './useLessonParam';

function DualParamProbe() {
  const [a, setA] = useLessonParam('a', 'x', ['x', 'y']);
  const [b, setB] = useLessonParam('b', '0', ['0', '1', '2']);
  const loc = useLocation();
  return (
    <div>
      <span data-testid="state">{`${a}:${b}:${loc.search}`}</span>
      <button
        type="button"
        onClick={() => {
          setA('y');
          setB('2');
        }}
      >
        both
      </button>
      <button
        type="button"
        onClick={() => {
          setA(null);
          setB('1');
        }}
      >
        reset-a-set-b
      </button>
      <button
        type="button"
        onClick={() => {
          setA('y');
          // a second update after an await (before the router has committed the first)
          void Promise.resolve().then(() => setB('2'));
        }}
      >
        across-microtask
      </button>
      <button type="button" onClick={() => setA('x', { explicit: true })}>
        explicit-default
      </button>
      <button type="button" onClick={() => setA('x')}>
        plain-default
      </button>
    </div>
  );
}

describe('useLessonParam', () => {
  it('batches multiple synchronous setter calls in one handler without clobbering', async () => {
    render(
      <MemoryRouter initialEntries={['/en/lessons/test']}>
        <DualParamProbe />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('state').textContent).toBe('x:0:');

    await act(async () => {
      fireEvent.click(screen.getByText('both'));
    });
    const textAfterBoth = screen.getByTestId('state').textContent!;
    expect(textAfterBoth.startsWith('y:2:')).toBe(true);
    expect(new URLSearchParams(textAfterBoth.split(':')[2]).toString()).toBe('a=y&b=2');

    await act(async () => {
      fireEvent.click(screen.getByText('reset-a-set-b'));
    });
    expect(screen.getByTestId('state').textContent).toBe('x:1:?b=1');
  });

  it('keeps both parameters when the second update comes a microtask later', async () => {
    render(
      <MemoryRouter initialEntries={['/en/lessons/test']}>
        <DualParamProbe />
      </MemoryRouter>,
    );
    await act(async () => {
      fireEvent.click(screen.getByText('across-microtask'));
      await Promise.resolve();
    });
    const text = screen.getByTestId('state').textContent!;
    expect(new URLSearchParams(text.split(':')[2]).toString()).toBe('a=y&b=2');
  });

  it('switches mode and presets cleanly when lessons update multiple URL params in one click', async () => {
    const router1 = createMemoryRouter(
      [{ path: '/:lang/lessons/x', element: <VmConsiderationsLesson /> }],
      { initialEntries: ['/en/lessons/x'] },
    );
    const view1 = render(
      <I18nProvider locale="en">
        <RouterProvider router={router1} />
      </I18nProvider>,
    );
    const pinBtn = view1.getByRole('button', { name: /I\/O interlock/i });
    await act(async () => {
      fireEvent.click(pinBtn);
    });
    expect(pinBtn.getAttribute('aria-pressed')).toBe('true');
    view1.unmount();

    const router2 = createMemoryRouter(
      [{ path: '/:lang/lessons/y', element: <MessagePassingLesson /> }],
      { initialEntries: ['/en/lessons/y'] },
    );
    const view2 = render(
      <I18nProvider locale="en">
        <RouterProvider router={router2} />
      </I18nProvider>,
    );
    const capZero = view2.getByRole('button', { name: /0 \(no buffer\)/i });
    expect(capZero.getAttribute('aria-pressed')).toBe('true');

    const boundedPreset = view2.getByRole('button', { name: /Bounded buffer of 2/i });
    await act(async () => {
      fireEvent.click(boundedPreset);
    });
    expect(boundedPreset.getAttribute('aria-pressed')).toBe('true');
    const capTwo = view2.getByRole('button', { name: /2 \(bounded\)/i });
    expect(capTwo.getAttribute('aria-pressed')).toBe('true');
    view2.unmount();
  });
  it('drops a value it does not accept from the URL and keeps the valid ones', async () => {
    const router = createMemoryRouter([{ path: '/', element: <DualParamProbe /> }], {
      initialEntries: ['/?a=zzz&b=2&other=keep'],
    });
    render(<RouterProvider router={router} />);
    await act(async () => {});
    expect(router.state.location.search).toBe('?b=2&other=keep');
    expect(screen.getByTestId('state').textContent).toBe('x:2:?b=2&other=keep');
  });

  // Fix16 M-U04-01: a default chosen by hand next to ?preset= must reach the URL, or a reload lets
  // the preset fill in its own value again.
  it('writes a default value when asked to, and drops it otherwise', async () => {
    const router = createMemoryRouter([{ path: '/', element: <DualParamProbe /> }], {
      initialEntries: ['/?a=y&preset=p'],
    });
    render(<RouterProvider router={router} />);
    await act(async () => {
      fireEvent.click(screen.getByText('explicit-default'));
    });
    expect(router.state.location.search).toBe('?a=x&preset=p');
    expect(screen.getByTestId('state').textContent).toBe('x:0:?a=x&preset=p');
    await act(async () => {
      fireEvent.click(screen.getByText('plain-default'));
    });
    expect(router.state.location.search).toBe('?preset=p');
  });
});
