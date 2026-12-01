import { useEffect, useLayoutEffect, useState, type DependencyList, type RefObject } from 'react';

/** Smallest rendered SVG text on a phone (ARCHITECTURE §8): diagrams scale down to this, then scroll. */
export const MIN_TEXT_PX = 10;

/**
 * The CSS min-width (px) that keeps an SVG's smallest text at `minPx` or larger once the SVG is
 * scaled to its box: `viewBoxWidth × minPx ÷ smallestFont`. Put it on the SVG (or pass it as
 * `ScrollArea`'s `minWidth`) together with `w-full`, inside a `ScrollArea`, so the diagram shrinks
 * with the stage down to that width and scrolls beyond it.
 *
 *     <ScrollArea label={t('diagram')}>
 *       <svg viewBox="0 0 720 200" className="block w-full" style={{ minWidth: minWidthFor(720, 11) }}>
 */
export function minWidthFor(viewBoxWidth: number, smallestFont: number, minPx = MIN_TEXT_PX) {
  return Math.ceil((viewBoxWidth * minPx) / smallestFont);
}

/** True while `ref`'s content is wider than its box. Re-measured on resize of the box or content. */
export function useHorizontalOverflow(ref: RefObject<HTMLElement | null>): boolean {
  const [overflow, setOverflow] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setOverflow(el.scrollWidth > el.clientWidth + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const child of Array.from(el.children)) ro.observe(child);
    return () => ro.disconnect();
  }, [ref]);
  return overflow;
}

/** `matchMedia(query).matches`, kept up to date; false where `matchMedia` is missing (tests). */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return;
    setMatches(mq.matches);
    const on = () => setMatches(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, [query]);
  return matches;
}

/**
 * Horizontal scroll that brings `el` into view inside `container` (with `margin` px to spare), or
 * null when it is already visible. Scrolls only the container — never the page, unlike
 * `Element.scrollIntoView`. An element wider than the box is aligned to its left edge.
 */
export function scrollLeftToShow(container: Element, el: Element, current: number, margin = 24) {
  const c = container.getBoundingClientRect();
  const e = el.getBoundingClientRect();
  if (e.left >= c.left + margin && e.right <= c.right - margin) return null;
  if (e.width > c.width - 2 * margin || e.left < c.left + margin)
    return Math.max(0, current + e.left - c.left - margin);
  return current + e.right - c.right + margin;
}

/**
 * Keep the current step's element visible in a horizontally scrolling timeline (Gantt, clocks):
 * after every change of `deps`, scroll `containerRef` sideways so that `target` (a CSS selector
 * looked up inside the container, or a ref) is in view. Does nothing when the container does not
 * overflow. Smooth unless the reader prefers reduced motion.
 *
 *     const box = useRef<HTMLDivElement>(null);
 *     useScrollIntoView(box, '[data-current]', [player.index]);
 *     <ScrollArea ref={box} label={t('timeline')}>…<rect data-current={i === now || undefined} />…
 */
export function useScrollIntoView(
  containerRef: RefObject<HTMLElement | null>,
  target: string | RefObject<Element | null>,
  deps: DependencyList,
) {
  useEffect(() => {
    const c = containerRef.current;
    if (!c || c.scrollWidth <= c.clientWidth + 1) return;
    const el = typeof target === 'string' ? c.querySelector(target) : target.current;
    if (!el) return;
    const left = scrollLeftToShow(c, el, c.scrollLeft);
    if (left === null) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (typeof c.scrollTo === 'function')
      c.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' });
    else c.scrollLeft = left;
    // The caller's deps decide when to re-run (normally the step index).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
