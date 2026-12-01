import { useEffect, useMemo, useRef } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { Icon } from './Icon';
import { SPEEDS, isTypingTarget, type PlayerControls } from './usePlayer';

/** A noteworthy step (preemption, page fault …) marked on the timeline. */
export interface PlayerMarker {
  index: number;
  tone: 'accent' | 'ok' | 'warn' | 'err';
  label: string;
}

interface PlayerProps {
  player: PlayerControls;
  /** Bind Space / arrows / Home / End / R on the window. Only one player per page should. */
  keyboard?: boolean;
  /** Steps to mark under the scrubber, with previous/next-event buttons (and [ / ] keys). */
  markers?: readonly PlayerMarker[];
}

const MARK_TONE: Record<PlayerMarker['tone'], string> = {
  accent: 'bg-accent',
  ok: 'bg-ok',
  warn: 'bg-warn',
  err: 'bg-err',
};
/** Ticks beyond this are thinned out visually (navigation still visits every marker). */
const MAX_TICKS = 80;

const INTERACTIVE_ROLES = new Set(['button', 'tab', 'switch', 'checkbox', 'radio', 'link']);

export function Player({ player, keyboard = true, markers }: PlayerProps) {
  const { t, withColon } = useI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef(player);
  playerRef.current = player;
  const sorted = useMemo(() => [...(markers ?? [])].sort((a, b) => a.index - b.index), [markers]);
  const prevMark = sorted.filter((m) => m.index < player.index).at(-1);
  const nextMark = sorted.find((m) => m.index > player.index);
  const jumpRef = useRef({ prevMark, nextMark });
  jumpRef.current = { prevMark, nextMark };

  useEffect(() => {
    if (!keyboard) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey || isTypingTarget(e.target)) return;
      const p = playerRef.current;
      const actions: Record<string, () => void> = {
        ' ': p.toggle,
        ArrowRight: p.next,
        ArrowLeft: p.prev,
        Home: p.first,
        End: p.last,
        r: p.first,
        R: p.first,
        '[': () => jumpRef.current.prevMark && p.seek(jumpRef.current.prevMark.index),
        ']': () => jumpRef.current.nextMark && p.seek(jumpRef.current.nextMark.index),
      };
      const action = actions[e.key];
      if (!action) return;

      // Let Space activate focused buttons/links/ARIA widgets normally, and arrows navigate radio groups.
      if (e.target instanceof Element) {
        const role = e.target.getAttribute('role');
        if (
          e.key === ' ' &&
          (e.target instanceof HTMLButtonElement ||
            e.target instanceof HTMLAnchorElement ||
            e.target instanceof HTMLInputElement ||
            (role !== null && INTERACTIVE_ROLES.has(role)))
        ) {
          return;
        }
        if (
          e.target instanceof HTMLInputElement &&
          e.target.type === 'radio' &&
          (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
        ) {
          return;
        }
        if (
          role === 'tab' &&
          (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End')
        ) {
          return;
        }
        if (
          role === 'region' &&
          (e.key === ' ' ||
            e.key === 'ArrowLeft' ||
            e.key === 'ArrowRight' ||
            e.key === 'Home' ||
            e.key === 'End')
        ) {
          return;
        }
      }

      // Do not hijack keys once the stage/player section is scrolled out of view (e.g. reading prose or taking the quiz),
      // including when it sits scrolled behind the sticky top header.
      if (rootRef.current) {
        const area = rootRef.current.closest('section') ?? rootRef.current;
        const rect = area.getBoundingClientRect();
        if (rect.height > 0) {
          const headerBottom =
            document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
          if (rect.bottom <= headerBottom + 8 || rect.top >= window.innerHeight) return;
        }
      }

      e.preventDefault();
      action();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [keyboard]);

  const { index, length, playing } = player;

  return (
    <div
      ref={rootRef}
      className="flex flex-wrap items-center gap-2"
      role="group"
      aria-label={t('player.scrub')}
    >
      <div className="flex items-center gap-1">
        <button
          className="btn px-2"
          onClick={player.first}
          disabled={index === 0}
          title={`${t('player.first')} (Home)`}
          aria-label={t('player.first')}
        >
          <Icon name="first" />
        </button>
        <button
          className="btn px-2"
          onClick={player.prev}
          disabled={index === 0}
          title={`${t('player.prev')} (←)`}
          aria-label={t('player.prev')}
        >
          <Icon name="prev" />
        </button>
        <button
          className="btn btn-primary w-11 px-2"
          onClick={player.toggle}
          title={`${playing ? t('player.pause') : t('player.play')} (Space)`}
          aria-label={playing ? t('player.pause') : t('player.play')}
        >
          <Icon name={playing ? 'pause' : 'play'} />
        </button>
        <button
          className="btn px-2"
          onClick={player.next}
          disabled={player.atEnd}
          title={`${t('player.next')} (→)`}
          aria-label={t('player.next')}
        >
          <Icon name="next" />
        </button>
        <button
          className="btn px-2"
          onClick={player.last}
          disabled={player.atEnd}
          title={`${t('player.last')} (End)`}
          aria-label={t('player.last')}
        >
          <Icon name="last" />
        </button>
      </div>
      <div className="relative min-w-[8rem] flex-1">
        <input
          type="range"
          className="w-full accent-[rgb(var(--accent))]"
          min={0}
          max={Math.max(0, length - 1)}
          value={index}
          onChange={(e) => player.seek(Number(e.target.value))}
          aria-label={t('player.scrub')}
        />
        {sorted.length > 0 && length > 1 && (
          // Visual ticks only: keyboard users get the previous/next-event buttons below.
          <div
            className="pointer-events-none absolute inset-x-2 -bottom-1 h-1.5"
            aria-hidden="true"
          >
            {sorted
              .filter(
                (_, i) =>
                  sorted.length <= MAX_TICKS || i % Math.ceil(sorted.length / MAX_TICKS) === 0,
              )
              .map((m) => (
                <span
                  key={m.index}
                  title={m.label}
                  className={`absolute top-0 h-1.5 w-1 -translate-x-1/2 rounded-sm ${MARK_TONE[m.tone]}`}
                  style={{ left: `${(m.index / (length - 1)) * 100}%` }}
                />
              ))}
          </div>
        )}
      </div>
      {sorted.length > 0 && (
        <div className="flex items-center gap-1" role="group" aria-label={t('player.events')}>
          <button
            type="button"
            className="btn px-2 py-1 text-xs"
            disabled={!prevMark}
            onClick={() => prevMark && player.seek(prevMark.index)}
            title={`${prevMark?.label ?? t('player.prevEvent')} ([)`}
            aria-label={
              prevMark ? withColon(t('player.prevEvent')) + prevMark.label : t('player.prevEvent')
            }
          >
            ⟨
            <span
              className={`inline-block h-2 w-2 rounded-sm ${prevMark ? MARK_TONE[prevMark.tone] : 'bg-border'}`}
            />
          </button>
          <button
            type="button"
            className="btn px-2 py-1 text-xs"
            disabled={!nextMark}
            onClick={() => nextMark && player.seek(nextMark.index)}
            title={`${nextMark?.label ?? t('player.nextEvent')} (])`}
            aria-label={
              nextMark ? withColon(t('player.nextEvent')) + nextMark.label : t('player.nextEvent')
            }
          >
            <span
              className={`inline-block h-2 w-2 rounded-sm ${nextMark ? MARK_TONE[nextMark.tone] : 'bg-border'}`}
            />
            ⟩
          </button>
        </div>
      )}
      <span className="text-xs tabular-nums text-muted" aria-live="off">
        {t('player.position', { i: index + 1, n: length })}
      </span>
      <label className="flex items-center gap-1 text-xs text-muted">
        <span className="sr-only">{t('player.speed')}</span>
        <select
          className="input w-auto py-0.5"
          value={player.speed}
          onChange={(e) => player.setSpeed(Number(e.target.value))}
          title={t('player.speed')}
        >
          {SPEEDS.map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
