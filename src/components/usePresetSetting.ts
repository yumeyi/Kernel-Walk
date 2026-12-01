import { useState } from 'react';
import { useLessonParam } from './useLessonParam';

/**
 * A lesson setting (mode, algorithm, scenario …) that presets also pick. A preset implies its
 * value, so the URL carries the setting only when it was chosen by hand: `?mode=x` then survives
 * a reload or a shared link, and together with `useActionLog`'s `manualKeys` it marks the run as
 * hand-made. `presetValue` is the value of the preset named in the URL (or the first preset).
 */
export function usePresetSetting<T extends string>(
  key: string,
  allowed: readonly T[],
  presetValue: T,
): [T, (next: T, byPreset: boolean) => void] {
  const [urlValue, setUrlValue] = useLessonParam<'' | T>(key, '', ['', ...allowed]);
  const [value, setValue] = useState<T>(urlValue || presetValue);
  const set = (next: T, byPreset: boolean) => {
    setValue(next);
    setUrlValue(byPreset ? null : next);
  };
  return [value, set];
}
