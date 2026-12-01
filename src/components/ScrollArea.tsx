import { forwardRef, useImperativeHandle, useRef, type ReactNode } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { useHorizontalOverflow } from './scrollLayout';

/**
 * Horizontal scroller for a stage diagram that cannot shrink further without its text dropping
 * below 10 px (ARCHITECTURE §8). The diagram scales with the stage down to `minWidth`
 * (`minWidthFor(viewBoxWidth, smallestFont)`), and scrolls beyond that. While the content
 * overflows it shows an edge fade on the side that has more, a one-line hint (“← scroll →”),
 * and becomes a focusable, labelled region so keyboard users can scroll it with the arrow keys.
 * The ref is the scrolling element (for `useScrollIntoView`).
 */
export const ScrollArea = forwardRef<
  HTMLDivElement,
  {
    /** Accessible name of the scroll region, e.g. the diagram's title. */
    label: string;
    /** Minimum width (px) of the content; omit when the child sets its own min-width. */
    minWidth?: number;
    className?: string;
    children: ReactNode;
  }
>(function ScrollArea({ label, minWidth, className = '', children }, ref) {
  const { t } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => box.current!, []);
  const overflow = useHorizontalOverflow(box);
  return (
    <div className={className} data-scroll-area="">
      <div
        ref={box}
        className="scroll-area overflow-x-auto rounded outline-none focus-visible:ring-2 focus-visible:ring-accent"
        {...(overflow
          ? { role: 'region', 'aria-label': label, tabIndex: 0, 'data-overflow': '' }
          : {})}
      >
        <div style={minWidth ? { minWidth } : undefined}>{children}</div>
      </div>
      {overflow && (
        <p className="m-0 mt-1 text-center text-xs text-muted" aria-hidden="true">
          {t('scroll.hint')}
        </p>
      )}
    </div>
  );
});
