import { render, renderHook, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import { ScrollArea } from './ScrollArea';
import { minWidthFor, scrollLeftToShow, useScrollIntoView } from './scrollLayout';

/** jsdom has no layout: fake an element's box and scroll widths. */
function fakeBox(el: HTMLElement, clientWidth: number, scrollWidth: number) {
  Object.defineProperty(el, 'clientWidth', { configurable: true, value: clientWidth });
  Object.defineProperty(el, 'scrollWidth', { configurable: true, value: scrollWidth });
}
const rect = (left: number, width: number) =>
  ({ left, right: left + width, width, top: 0, bottom: 10, height: 10, x: left, y: 0 }) as DOMRect;

afterEach(() => vi.restoreAllMocks());

describe('minWidthFor', () => {
  it('keeps the smallest text at 10 px: viewBox width × 10 ÷ smallest font', () => {
    expect(minWidthFor(640, 11)).toBe(582);
    expect(minWidthFor(720, 12)).toBe(600);
    expect(minWidthFor(300, 10)).toBe(300);
    expect(minWidthFor(640, 11, 12)).toBe(699);
  });
});

describe('ScrollArea', () => {
  const show = (locale: 'en' | 'zh-TW' = 'en') =>
    render(
      <I18nProvider locale={locale}>
        <ScrollArea label="Timeline" minWidth={600}>
          <svg data-testid="svg" />
        </ScrollArea>
      </I18nProvider>,
    );

  it('is a plain wrapper while the content fits', () => {
    const { container } = show();
    expect(container.querySelector('[data-scroll-area]')).not.toBeNull();
    expect(screen.queryByRole('region')).toBeNull();
    expect(container.textContent).toBe('');
    expect((screen.getByTestId('svg').parentElement as HTMLElement).style.minWidth).toBe('600px');
  });

  it('becomes a focusable labelled region with a hint while it overflows', () => {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(600);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(352);
    show('zh-TW');
    const region = screen.getByRole('region', { name: 'Timeline' });
    expect(region).toHaveAttribute('tabindex', '0');
    expect(screen.getByText('← 左右滑動 →')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('scrollLeftToShow', () => {
  const box = document.createElement('div');
  const el = document.createElement('div');
  const at = (boxLeft: number, boxW: number, elLeft: number, elW: number) => {
    box.getBoundingClientRect = () => rect(boxLeft, boxW);
    el.getBoundingClientRect = () => rect(elLeft, elW);
  };

  it('leaves a visible element alone', () => {
    at(0, 300, 100, 40);
    expect(scrollLeftToShow(box, el, 50)).toBeNull();
  });

  it('scrolls right so an element past the right edge ends `margin` px inside', () => {
    at(0, 300, 320, 40);
    expect(scrollLeftToShow(box, el, 50)).toBe(50 + 360 - 300 + 24);
  });

  it('scrolls left (never below 0) for an element before the left edge', () => {
    at(0, 300, -80, 40);
    expect(scrollLeftToShow(box, el, 200)).toBe(200 - 80 - 24);
    expect(scrollLeftToShow(box, el, 50)).toBe(0);
  });
});

describe('useScrollIntoView', () => {
  it('scrolls the container (not the page) to the target after each change', () => {
    const box = document.createElement('div');
    box.innerHTML = '<span data-current></span>';
    fakeBox(box, 300, 900);
    box.getBoundingClientRect = () => rect(0, 300);
    (box.firstElementChild as HTMLElement).getBoundingClientRect = () => rect(500, 30);
    box.scrollTo = vi.fn() as unknown as typeof box.scrollTo;
    const { rerender } = renderHook(
      ({ i }) => {
        const ref = useRef<HTMLElement>(box);
        useScrollIntoView(ref, '[data-current]', [i]);
      },
      { initialProps: { i: 0 } },
    );
    expect(box.scrollTo).toHaveBeenCalledWith({ left: 254, behavior: 'smooth' });
    rerender({ i: 1 });
    expect(box.scrollTo).toHaveBeenCalledTimes(2);
  });

  it('does nothing when the container does not overflow', () => {
    const box = document.createElement('div');
    box.innerHTML = '<span data-current></span>';
    fakeBox(box, 300, 300);
    box.scrollTo = vi.fn() as unknown as typeof box.scrollTo;
    renderHook(() => useScrollIntoView(useRef<HTMLElement>(box), '[data-current]', []));
    expect(box.scrollTo).not.toHaveBeenCalled();
  });
});
