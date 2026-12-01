import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

export interface PanZoomView {
  /** Scale (screen px per layout unit). */
  k: number;
  /** Screen position of the layout origin. */
  x: number;
  y: number;
}

const DRAG_THRESHOLD = 4;
const MAX_K = 4;
const FALLBACK = { w: 800, h: 600 };

/**
 * Hand-written pan & zoom for an SVG whose content is centered on (0, 0):
 * drag to pan, Ctrl/⌘ + wheel or pinch to zoom around the pointer. A plain wheel scrolls the page
 * (so the map is never a scroll trap) and raises `wheelHint` briefly. A drag never triggers a click on the
 * node it started on. `extent` is the layout radius that `fit()` makes visible.
 */
export function usePanZoom(svgRef: RefObject<SVGSVGElement | null>, extent: number) {
  const [size, setSize] = useState(FALLBACK);
  const [view, setView] = useState<PanZoomView>(() => fitView(FALLBACK, extent));
  /** True while the last change was programmatic, so the view may animate. */
  const [animate, setAnimate] = useState(false);
  /** True for a moment after a plain wheel over the map, to explain Ctrl/⌘ + wheel. */
  const [wheelHint, setWheelHint] = useState(false);
  const viewRef = useRef(view);
  viewRef.current = view;
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const minK = fitView(size, extent).k * 0.5;
  const minKRef = useRef(minK);
  minKRef.current = minK;

  const apply = useCallback((next: PanZoomView, animated: boolean) => {
    setAnimate(animated);
    setView(next);
  }, []);

  const zoomAt = useCallback(
    (factor: number, px: number, py: number, animated: boolean) => {
      const v = viewRef.current;
      const k = Math.min(MAX_K, Math.max(minKRef.current, v.k * factor));
      const r = k / v.k;
      apply({ k, x: px - (px - v.x) * r, y: py - (py - v.y) * r }, animated);
    },
    [apply],
  );

  const fit = useCallback(() => apply(fitView(sizeRef.current, extent), true), [apply, extent]);

  const zoomBy = useCallback(
    (factor: number) => zoomAt(factor, sizeRef.current.w / 2, sizeRef.current.h / 2, true),
    [zoomAt],
  );

  /** Pan (and zoom in to at least `minScale`) so a layout point is in the middle of the view. */
  const centerOn = useCallback(
    (lx: number, ly: number, minScale = 0) => {
      const { w, h } = sizeRef.current;
      const k = Math.min(MAX_K, Math.max(viewRef.current.k, minScale));
      apply({ k, x: w / 2 - lx * k, y: h / 2 - ly * k }, true);
    },
    [apply],
  );

  // Track the element size; refit whenever the size or the extent changes.
  useEffect(() => {
    const el = svgRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => {
      const w = entry?.contentRect.width ?? 0;
      const h = entry?.contentRect.height ?? 0;
      if (w > 0 && h > 0) setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [svgRef]);

  useEffect(() => {
    apply(fitView(size, extent), false);
  }, [size, extent, apply]);

  // Pointer gestures. Listeners are attached natively: wheel must be non-passive to stop page zoom.
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const pointers = new Map<number, { x: number; y: number }>();
    let start: { x: number; y: number } | null = null;
    let dragging = false;
    let suppressClick = false;
    let pinchDist = 0;

    const local = (e: { clientX: number; clientY: number }) => {
      const rect = el.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const twoPointers = () => {
      const [a, b] = [...pointers.values()];
      return { a: a!, b: b! };
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      pointers.set(e.pointerId, local(e));
      if (pointers.size === 1) {
        start = local(e);
        dragging = false;
        suppressClick = false;
      } else if (pointers.size === 2) {
        const { a, b } = twoPointers();
        pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
        dragging = true;
      }
    };
    const onMove = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const p = local(e);
      pointers.set(e.pointerId, p);
      if (pointers.size === 2) {
        const { a, b } = twoPointers();
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDist > 0) zoomAt(d / pinchDist, (a.x + b.x) / 2, (a.y + b.y) / 2, false);
        pinchDist = d;
        suppressClick = true;
        return;
      }
      if (!dragging && start && Math.hypot(p.x - start.x, p.y - start.y) > DRAG_THRESHOLD) {
        dragging = true;
        suppressClick = true;
        // Capture only once it is a real drag, so plain clicks still reach the node underneath.
        el.setPointerCapture?.(e.pointerId);
      }
      if (dragging) {
        const v = viewRef.current;
        apply({ k: v.k, x: v.x + p.x - prev.x, y: v.y + p.y - prev.y }, false);
      }
    };
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinchDist = 0;
      if (pointers.size === 0) {
        start = null;
        dragging = false;
      }
    };
    const onClickCapture = (e: MouseEvent) => {
      if (suppressClick) {
        e.stopPropagation();
        e.preventDefault();
        suppressClick = false;
      }
    };
    let hintTimer: ReturnType<typeof setTimeout> | undefined;
    const onWheel = (e: WheelEvent) => {
      // Trackpad pinch arrives as a wheel event with ctrlKey set, so it still zooms.
      if (!e.ctrlKey && !e.metaKey) {
        setWheelHint(true);
        clearTimeout(hintTimer);
        hintTimer = setTimeout(() => setWheelHint(false), 1500);
        return;
      }
      e.preventDefault();
      const p = local(e);
      zoomAt(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0015)), p.x, p.y, false);
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('click', onClickCapture, true);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('click', onClickCapture, true);
      el.removeEventListener('wheel', onWheel);
      clearTimeout(hintTimer);
    };
  }, [svgRef, zoomAt, apply]);

  return { view, size, animate, fit, zoomBy, centerOn, wheelHint };
}

function fitView(size: { w: number; h: number }, extent: number): PanZoomView {
  const k = Math.min(size.w, size.h) / (2 * extent);
  return { k, x: size.w / 2, y: size.h / 2 };
}
