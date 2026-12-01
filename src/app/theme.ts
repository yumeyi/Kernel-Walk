import { useCallback, useEffect, useRef, useState } from 'react';

export type Theme = 'light' | 'dark';
const KEY = 'osx.theme';

function current(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

/** The initial theme is applied by an inline script in index.html before first paint. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(current);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Persist outside the state updater: updaters must stay pure (StrictMode may call them twice).
  const toggle = useCallback(() => {
    const next: Theme = themeRef.current === 'dark' ? 'light' : 'dark';
    themeRef.current = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // preference just won't persist
    }
    setTheme(next);
  }, []);

  return { theme, toggle };
}
