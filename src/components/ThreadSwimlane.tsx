import { useRef } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { parseInline } from './inlineMarkup';
import { procFill, procInk } from './procColor';
import { ScrollArea } from './ScrollArea';
import { useScrollIntoView } from './scrollLayout';

export interface SwimlaneLane {
  id: string;
  label: string;
  colorIdx: number;
}

export interface SwimlaneEvent {
  laneId: string;
  label: string;
  tone?: 'normal' | 'ok' | 'warn' | 'err';
  title?: string;
}

const TONE_RING: Record<NonNullable<SwimlaneEvent['tone']>, string> = {
  normal: '',
  ok: 'ring-2 ring-ok',
  warn: 'ring-2 ring-warn',
  err: 'ring-2 ring-err',
};

/**
 * Shared thread/process interleaving swimlane for synchronization lessons.
 * Column `i` corresponds to action `i` (seeking to step `i + 1`). Cells are labelled by action
 * number ("Action 3"), which is one less than the player's step number (step 1 is the start).
 */
export function ThreadSwimlane({
  lanes,
  events,
  activeStep,
  onSeek,
}: {
  lanes: readonly SwimlaneLane[];
  events: readonly SwimlaneEvent[];
  activeStep: number;
  onSeek?: (step: number) => void;
}) {
  const { t } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  // A long run scrolls sideways on a phone; keep the current action's column in view.
  useScrollIntoView(box, '[data-current]', [activeStep, events.length]);

  return (
    <section
      aria-label={t('swimlane.title')}
      className="rounded-lg border border-border bg-surface px-3 py-2 text-xs"
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <h3 className="label m-0">{t('swimlane.title')}</h3>
        {events.length > 0 && (
          <span className="tabular-nums text-[11px] text-muted">
            {/* counts actions done, not player steps (step 1 is the start, before any action) */}
            {t('swimlane.count', { n: activeStep, total: events.length })}
          </span>
        )}
      </div>
      {events.length === 0 ? (
        <p className="m-0 text-muted">{t('swimlane.empty')}</p>
      ) : (
        <ScrollArea ref={box} label={t('swimlane.title')}>
          <table className="border-separate border-spacing-x-1 border-spacing-y-1 text-left">
            <thead>
              <tr>
                <th
                  scope="col"
                  className="sticky left-0 z-10 bg-surface pr-2 font-medium text-muted"
                >
                  <span className="sr-only">{t('swimlane.title')}</span>
                </th>
                {events.map((_, i) => (
                  <th
                    key={i}
                    scope="col"
                    data-current={activeStep === i + 1 || undefined}
                    className={`min-w-7 text-center text-[10px] font-medium tabular-nums ${
                      activeStep === i + 1 ? 'font-bold text-accent' : 'text-muted'
                    }`}
                  >
                    {i + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lanes.map((lane) => (
                <tr key={lane.id}>
                  <th
                    scope="row"
                    className="sticky left-0 z-10 whitespace-nowrap bg-surface pr-2 font-semibold text-text"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
                        style={{ background: procFill(lane.colorIdx) }}
                      />
                      <span>{lane.label}</span>
                    </span>
                  </th>
                  {events.map((ev, i) => {
                    if (ev.laneId !== lane.id) {
                      return (
                        <td
                          key={i}
                          className="h-6 min-w-7 border-b border-border/40 text-center text-muted/30"
                        >
                          ·
                        </td>
                      );
                    }
                    const stepNum = i + 1;
                    const current = activeStep === stepNum;
                    const future = stepNum > activeStep;
                    const tone = ev.tone ?? 'normal';
                    const stepLabel = t('swimlane.step', { n: stepNum });
                    // titles are narration strings: drop their `code` / **bold** markers
                    const title = ev.title
                      ? parseInline(ev.title)
                          .map((p) => p.text)
                          .join('')
                      : undefined;
                    const aria = `${lane.label} · ${stepLabel}${title ? ` · ${title}` : ev.label ? ` · ${ev.label}` : ''}`;
                    return (
                      <td key={i} className="p-0 text-center">
                        <button
                          type="button"
                          onClick={() => onSeek?.(stepNum)}
                          aria-label={aria}
                          aria-current={current ? 'step' : undefined}
                          title={title ?? ev.label}
                          style={{
                            background: procFill(lane.colorIdx),
                            color: procInk(lane.colorIdx),
                          }}
                          className={`inline-flex h-6 min-w-7 items-center justify-center whitespace-nowrap rounded px-1.5 text-[11px] font-semibold transition-opacity ${
                            TONE_RING[tone]
                          } ${current ? 'outline outline-2 outline-offset-1 outline-accent' : ''} ${
                            future ? 'opacity-40' : 'opacity-100'
                          }`}
                        >
                          {ev.label}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
      )}
    </section>
  );
}
