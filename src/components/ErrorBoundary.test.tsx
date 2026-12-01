import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { lazy, Suspense, useState, type ComponentType } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

describe('ErrorBoundary', () => {
  it('retries a failed lazy chunk with a fresh import after onReset', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let fail = true;
    const load = vi.fn(async (): Promise<{ default: ComponentType }> => {
      if (fail) throw new Error('chunk failed');
      return { default: () => <p>Loaded</p> };
    });
    let cached: ComponentType | null = null;
    const get = () => (cached ??= lazy(load));

    function Host() {
      const [, setN] = useState(0);
      const Region = get();
      return (
        <ErrorBoundary
          onReset={() => {
            cached = null;
            setN((n) => n + 1);
          }}
          fallback={(reset) => (
            <button type="button" onClick={reset}>
              Retry
            </button>
          )}
        >
          <Suspense fallback={<p>Loading</p>}>
            <Region />
          </Suspense>
        </ErrorBoundary>
      );
    }

    render(<Host />);
    const retry = await screen.findByRole('button', { name: 'Retry' });
    fail = false;
    await act(() => user.click(retry));
    expect(await screen.findByText('Loaded')).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(2);
    vi.restoreAllMocks();
  });
});
