import { useLayoutEffect, useRef, useState } from 'react';
import { useLessonParam } from './useLessonParam';

/** What `useActionLog` (through its `manualKeys`) needs from a mounted preset setting. */
export interface PresetSettingHandle {
  /** Write the current value to the URL: the run on screen is hand-made, not a preset's. */
  pin: () => void;
  /** Drop the key from the URL: the preset named there implies the value again. */
  unpin: () => void;
  /** The page opened with a valid value for this key in the URL. */
  fromUrl: boolean;
}

// Mounted settings by URL key. `useActionLog` finds them by its `manualKeys`, so a lesson does not
// have to wire each setting to the log. Only one lesson is mounted at a time on the site.
const mounted = new Map<string, Set<PresetSettingHandle>>();

/** The mounted preset settings for these URL keys (see `useActionLog`'s `manualKeys`). */
export function presetSettings(keys: readonly string[]): PresetSettingHandle[] {
  return keys.flatMap((k) => [...(mounted.get(k) ?? [])]);
}

/**
 * A lesson setting (mode, algorithm, scenario …) that presets also pick. A preset implies its
 * value, so the URL carries the setting only when it was chosen by hand: `?mode=x` then survives
 * a reload or a shared link, and together with `useActionLog`'s `manualKeys` it marks the run as
 * hand-made. `presetValue` is the value of the preset named in the URL (or the first preset).
 *
 * A run edited by hand (an action, an undo …) pins the value in the URL through `useActionLog`, so
 * a reload keeps the setting instead of falling back to the first preset's; restoring the preset's
 * own run unpins it again (Fix16 M-U09-01).
 */
export function usePresetSetting<T extends string>(
  key: string,
  allowed: readonly T[],
  presetValue: T,
): [T, (next: T, byPreset: boolean) => void] {
  const [urlValue, setUrlValue] = useLessonParam<'' | T>(key, '', ['', ...allowed]);
  const [value, setValue] = useState<T>(urlValue || presetValue);
  const [fromUrl] = useState(urlValue !== '');
  // The value as of the latest `set`, for a pin in the same event (before React re-renders).
  const latest = useRef<T>(value);
  const set = (next: T, byPreset: boolean) => {
    latest.current = next;
    setValue(next);
    setUrlValue(byPreset ? null : next);
  };
  useLayoutEffect(() => {
    const handle: PresetSettingHandle = {
      pin: () => setUrlValue(latest.current),
      unpin: () => setUrlValue(null),
      fromUrl,
    };
    const set = mounted.get(key) ?? new Set();
    set.add(handle);
    mounted.set(key, set);
    return () => {
      set.delete(handle);
      if (set.size === 0) mounted.delete(key);
    };
  }, [key, setUrlValue, fromUrl]);
  return [value, set];
}
