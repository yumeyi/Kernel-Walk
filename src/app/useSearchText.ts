import { useEffect, useRef, useState } from 'react';

/**
 * A search box whose text lives in the URL (`?q=`). Binding the input straight to the URL drops
 * keystrokes and breaks IME composition (注音), because the router commits URL updates in a
 * transition, so the input briefly re-renders with an older value. Keep the text local, filter on
 * it immediately, and write it to the URL after a short pause. A URL change made elsewhere (back
 * button, a link) is adopted when no edit is waiting to be written.
 */
export function useSearchText(
  urlValue: string,
  commit: (value: string) => void,
  delayMs = 250,
): [string, (value: string) => void] {
  const [text, setText] = useState(urlValue);
  const [seenUrl, setSeenUrl] = useState(urlValue);
  const timer = useRef<number | undefined>(undefined);
  const commitRef = useRef(commit);
  commitRef.current = commit;

  if (urlValue !== seenUrl) {
    setSeenUrl(urlValue);
    if (timer.current === undefined) setText(urlValue);
  }

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const change = (value: string) => {
    setText(value);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      commitRef.current(value);
    }, delayMs);
  };
  return [text, change];
}
