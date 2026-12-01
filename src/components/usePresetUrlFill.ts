import { useLayoutEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * For lessons whose presets also pick a mode or other settings: a link that names only
 * `?preset=X` (hand-written, shared or from a quiz) would otherwise load the preset's actions
 * under the default settings. On mount, `fill(id, has)` gets the URL preset and whether the URL
 * already carries a given key; it should set the preset's companion settings the URL leaves out.
 * Settings the URL does carry win, so links made by clicking stay exactly as they were.
 */
export function usePresetUrlFill(fill: (presetId: string, has: (key: string) => boolean) => void) {
  const [params] = useSearchParams();
  const initial = useRef<URLSearchParams | null>(params);
  useLayoutEffect(() => {
    const p = initial.current;
    initial.current = null;
    const id = p?.get('preset');
    if (p && id) fill(id, (k) => p.has(k));
    // Mount only: later URL changes come from the lesson's own setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
