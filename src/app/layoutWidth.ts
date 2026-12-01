import { createContext, useContext, useEffect } from 'react';

export const LayoutWidthContext = createContext<((wide: boolean) => void) | null>(null);

/** Allow a page to opt into a full-window container width while active. */
export function useWideLayout(active: boolean) {
  const setWide = useContext(LayoutWidthContext);
  useEffect(() => {
    if (!setWide) return;
    setWide(active);
    return () => setWide(false);
  }, [setWide, active]);
}
