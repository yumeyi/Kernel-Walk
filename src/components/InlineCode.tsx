import type { ReactNode } from 'react';
import { parseInline } from './inlineMarkup';

/**
 * Renders plain strings from lesson data that mark code with `backticks`, strong emphasis with
 * `**double asterisks**` and emphasis with `*single asterisks*`. Builds React elements only
 * (never raw HTML).
 */
export function InlineCode({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((s, i) => {
        let node: ReactNode = s.text;
        if (s.code) {
          node = (
            <code key={i} className="rounded bg-text/[0.08] px-1 font-mono text-[0.92em]">
              {s.text}
            </code>
          );
        }
        if (s.italic) node = <em key={i}>{node}</em>;
        return s.bold ? <strong key={i}>{node}</strong> : node;
      })}
    </>
  );
}
