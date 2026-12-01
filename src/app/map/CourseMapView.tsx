import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { useI18n } from '@/i18n/I18nProvider';
import { buildRelations, chapterEdges } from '@/lessons/lessonGraph';
import { LESSON_LINKS } from '@/lessons/lessonLinks';
import { chapterById, PARTS, type ChapterId } from '@/lessons/parts';
import { LESSONS, lessonById } from '@/lessons/registry';
import { loadProgress } from '../progress';
import { MapDetailPanel } from './MapDetailPanel';
import {
  branchPath,
  chapterKey,
  EXTENT,
  labelTransform,
  radialLayout,
  relationPath,
  RADIUS,
  type MapNode,
} from './radialLayout';
import { usePanZoom } from './usePanZoom';

type EdgeKind = 'pre' | 'next' | 'related' | 'overview';

interface Edge {
  key: string;
  from: MapNode;
  to: MapNode;
  kind: EdgeKind;
  count: number;
}

const EDGE_STYLE: Record<EdgeKind, { stroke: string; dash?: string; marker: boolean }> = {
  pre: { stroke: 'rgb(var(--warn))', marker: true },
  next: { stroke: 'rgb(var(--accent))', marker: true },
  related: { stroke: 'rgb(var(--muted))', dash: '6 5', marker: false },
  overview: { stroke: 'rgb(var(--muted) / 0.28)', marker: false },
};

const partColor = (pi: number, alpha = 1) => `rgb(var(--p${pi + 1}) / ${alpha})`;
/** Lesson label size in layout units (the `text-[11px]` below). */
const LESSON_FONT = 11;
/** Smallest on-screen size at which lesson names are still drawn. */
export const LABEL_MIN_PX = 6.5;

export interface CourseMapViewProps {
  /** Lesson ids matching the home page's search/type/level filters. */
  matches: ReadonlySet<string>;
  filtering: boolean;
}

/** Radial course map of the curriculum (home page `?view=map`). */
export default function CourseMapView({ matches, filtering }: CourseMapViewProps) {
  const { t, tl } = useI18n();
  const [params, setParams] = useSearchParams();
  const layout = useMemo(() => radialLayout(LESSONS), []);
  const svgRef = useRef<SVGSVGElement>(null);
  const markerId = useId().replace(/:/g, '');
  const hintId = useId();

  const progress = useMemo(() => loadProgress(), []);
  const visited = useMemo(() => new Set(progress.visited), [progress.visited]);
  const passed = useMemo(() => new Set(progress.quizPassed), [progress.quizPassed]);

  const relations = useMemo(() => buildRelations(LESSONS, LESSON_LINKS), []);
  const chapterPre = useMemo(() => chapterEdges(LESSONS, relations, 'prerequisites'), [relations]);
  const chapterRel = useMemo(() => chapterEdges(LESSONS, relations, 'related'), [relations]);

  // --- URL state ---------------------------------------------------------------------------
  const rawFocus = params.get('focus') ?? '';
  const focusNode = layout.nodes.get(rawFocus);
  const selected =
    focusNode && (focusNode.kind === 'lesson' || focusNode.kind === 'chapter') ? focusNode : null;
  const showRelated = params.get('related') !== '0';

  const setParam = useCallback(
    (key: string, value: string | null) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value === null) next.delete(key);
          else next.set(key, value);
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );
  const select = useCallback((key: string | null) => setParam('focus', key), [setParam]);

  // --- Which lessons are drawn ---------------------------------------------------------------
  const [expanded, setExpanded] = useState<ReadonlySet<ChapterId>>(new Set());
  const [showAll, setShowAll] = useState(false);
  const selectedLessonChapter = selected?.kind === 'lesson' ? selected.chapterId : undefined;
  const lessonShown = useCallback(
    (n: MapNode) =>
      showAll ||
      expanded.has(n.chapterId!) ||
      n.chapterId === selectedLessonChapter ||
      (filtering && matches.has(n.key)),
    [showAll, expanded, selectedLessonChapter, filtering, matches],
  );
  const shownLessons = useMemo(() => layout.lessons.filter(lessonShown), [layout, lessonShown]);
  const shownSet = useMemo(() => new Set(shownLessons.map((n) => n.key)), [shownLessons]);
  /** A lesson is drawn as itself when visible, otherwise relations attach to its chapter node. */
  const endpoint = useCallback(
    (lessonId: string) => {
      const n = layout.nodes.get(lessonId);
      if (!n) return undefined;
      return shownSet.has(lessonId) ? n : layout.nodes.get(chapterKey(n.chapterId!));
    },
    [layout, shownSet],
  );

  const extent = showAll || filtering ? EXTENT.lessons : EXTENT.chapters;
  const { view, size, animate, fit, zoomBy, centerOn, wheelHint } = usePanZoom(svgRef, extent);

  // A selection that arrives with the URL (shared link, back from a lesson) is brought into view
  // whenever the view is (re)fitted; clicks on the map itself never move the view.
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  useEffect(() => {
    const n = selectedRef.current;
    if (n) centerOn(n.x, n.y, n.kind === 'lesson' ? 0.9 : 0.7);
  }, [size, extent, centerOn]);

  // --- Relations of the selection --------------------------------------------------------------
  const { edges, highlight } = useMemo(() => {
    const out = new Map<string, Edge>();
    const hl = new Set<string>();
    const add = (from: MapNode | undefined, to: MapNode | undefined, kind: EdgeKind, count = 1) => {
      if (!from || !to || from.key === to.key) return;
      const key = `${kind}:${from.key}>${to.key}`;
      const e = out.get(key);
      if (e) e.count += count;
      else out.set(key, { key, from, to, kind, count });
    };
    const withAncestors = (n: MapNode | undefined) => {
      for (let cur = n; cur; cur = cur.parent ? layout.nodes.get(cur.parent) : undefined) {
        hl.add(cur.key);
      }
    };
    if (selected?.kind === 'lesson') {
      const rel = relations.get(selected.key);
      withAncestors(selected);
      for (const p of rel?.prerequisites ?? []) add(endpoint(p), selected, 'pre');
      for (const d of rel?.dependents ?? []) add(selected, endpoint(d), 'next');
      if (showRelated) for (const r of rel?.related ?? []) add(selected, endpoint(r), 'related');
    } else if (selected?.kind === 'chapter') {
      withAncestors(selected);
      for (const l of shownLessons) if (l.chapterId === selected.chapterId) hl.add(l.key);
      const ck = (id: string) => layout.nodes.get(chapterKey(id));
      for (const e of chapterPre) {
        if (e.to === selected.chapterId) add(ck(e.from), selected, 'pre', e.count);
        if (e.from === selected.chapterId) add(selected, ck(e.to), 'next', e.count);
      }
      if (showRelated) {
        for (const e of chapterRel) {
          if (e.from === selected.chapterId) add(selected, ck(e.to), 'related', e.count);
          if (e.to === selected.chapterId) add(selected, ck(e.from), 'related', e.count);
        }
      }
    } else {
      for (const e of chapterPre) {
        add(
          layout.nodes.get(chapterKey(e.from)),
          layout.nodes.get(chapterKey(e.to)),
          'overview',
          e.count,
        );
      }
    }
    for (const e of out.values()) {
      if (e.kind !== 'overview') {
        withAncestors(e.from);
        withAncestors(e.to);
      }
    }
    return { edges: [...out.values()], highlight: hl };
  }, [selected, relations, endpoint, showRelated, shownLessons, chapterPre, chapterRel, layout]);

  const chapterMatches = useMemo(() => {
    const s = new Set<string>();
    for (const id of matches) {
      const l = lessonById(id);
      if (l) {
        s.add(chapterKey(l.chapter.id));
        s.add(`part:${l.chapter.part.id}`);
      }
    }
    return s;
  }, [matches]);
  const dimmed = (n: MapNode) => {
    if (selected && !highlight.has(n.key)) return true;
    if (!filtering) return false;
    return n.kind === 'lesson' ? !matches.has(n.key) : !chapterMatches.has(n.key);
  };

  // --- Keyboard: roving tab index over chapters and their visible lessons ----------------------
  const order = useMemo(() => {
    const keys: string[] = [];
    for (const c of layout.chapters) {
      keys.push(c.key);
      for (const l of shownLessons) if (l.chapterId === c.chapterId) keys.push(l.key);
    }
    return keys;
  }, [layout, shownLessons]);
  const [active, setActive] = useState<string | null>(null);
  const tabStop =
    active && order.includes(active)
      ? active
      : selected && order.includes(selected.key)
        ? selected.key
        : order[0];

  const focusNodeKey = (key: string) => {
    setActive(key);
    const el = svgRef.current?.querySelector<SVGGElement>(`[data-node="${key}"]`);
    el?.focus({ preventScroll: true });
    const n = layout.nodes.get(key);
    if (n) {
      const sx = view.x + n.x * view.k;
      const sy = view.y + n.y * view.k;
      if (sx < 40 || sy < 40 || sx > size.w - 40 || sy > size.h - 40) centerOn(n.x, n.y);
    }
  };

  const onKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.nativeEvent.isComposing) return;
    const i = order.indexOf(tabStop ?? '');
    const go = (j: number) => {
      e.preventDefault();
      const key = order[(j + order.length) % order.length];
      if (key) focusNodeKey(key);
    };
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') go(i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(order.length - 1);
    else if (e.key === 'Escape' && selected) {
      e.preventDefault();
      clearSelection();
    }
  };

  /**
   * Deselecting a lesson hides it again when its chapter is collapsed; move keyboard focus to the
   * chapter first so it is not lost to <body>.
   */
  const clearSelection = () => {
    const n = selected;
    if (
      n?.kind === 'lesson' &&
      !(showAll || expanded.has(n.chapterId!) || (filtering && matches.has(n.key))) &&
      document.activeElement === svgRef.current?.querySelector(`[data-node="${n.key}"]`)
    ) {
      focusNodeKey(chapterKey(n.chapterId!));
    }
    select(null);
  };

  const toggleSelect = (key: string) => {
    setActive(key);
    if (selected?.key === key) clearSelection();
    else select(key);
  };

  /** Selection coming from the detail panel: also bring the node into view. */
  const selectAndReveal = (key: string) => {
    select(key);
    setActive(key);
    const n = layout.nodes.get(key);
    if (n) centerOn(n.x, n.y, n.kind === 'lesson' ? 0.9 : 0);
  };

  const toggleExpand = () => {
    if (!selected?.chapterId) return;
    const id = selected.chapterId;
    const opening = !expanded.has(id);
    setExpanded((prev) => {
      const next = new Set(prev);
      if (opening) next.add(id);
      else next.delete(id);
      return next;
    });
    if (opening) {
      const r = (RADIUS.chapter + RADIUS.lesson) / 2 + 80;
      centerOn(r * Math.cos(selected.angle), r * Math.sin(selected.angle));
    }
  };

  const browseChapter = (id: ChapterId) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('view');
        next.delete('focus');
        next.delete('related');
        next.set('chapter', id);
        return next;
      },
      { replace: false },
    );

  // --- Rendering ---------------------------------------------------------------------------
  const lessonLabel = (n: MapNode) => {
    const l = lessonById(n.key)!;
    const status = passed.has(n.key)
      ? ` (${t('progress.completed')})`
      : visited.has(n.key)
        ? ` (${t('progress.visited')})`
        : '';
    return {
      number: l.number,
      title: tl(l.meta.title),
      aria: `${l.number} ${tl(l.meta.title)}${status}`,
    };
  };

  const chapterLabel = (n: MapNode) => {
    const c = chapterById(n.chapterId!);
    return c ? `${t('map.chapterN', { n: c.number })} ${tl(c.title)}` : n.key;
  };

  const nodeProps = (key: string, label: string) => ({
    role: 'button',
    tabIndex: key === tabStop ? 0 : -1,
    'aria-label': label,
    'aria-pressed': selected?.key === key,
    'data-node': key,
    className:
      'map-node cursor-pointer outline-none [&:focus-visible>circle]:[stroke:rgb(var(--accent))] [&:focus-visible>circle]:[stroke-width:4]',
    onClick: () => toggleSelect(key),
    onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        toggleSelect(key);
      }
    },
    onFocus: () => setActive(key),
  });

  const renderEdge = (e: Edge) => {
    const s = EDGE_STYLE[e.kind];
    const w = e.kind === 'overview' ? 0.6 + 0.4 * e.count : Math.min(5, 1.6 + 0.6 * (e.count - 1));
    return (
      <path
        key={e.key}
        data-edge={e.kind}
        d={relationPath(e.from, e.to)}
        stroke={s.stroke}
        strokeWidth={w}
        strokeDasharray={s.dash}
        markerEnd={s.marker ? `url(#${markerId}-${e.kind})` : undefined}
      />
    );
  };

  const halo = {
    stroke: 'rgb(var(--surface))',
    strokeWidth: 4,
    strokeLinejoin: 'round' as const,
    paintOrder: 'stroke' as const,
  };
  // Lesson names are drawn only where they are legible: at a zoom where 11 px text would shrink
  // below LABEL_MIN_PX on screen ("Show all lessons" fitted to the view), lessons are dots, except
  // the selection and its relations. The node itself keeps its accessible name either way.
  const lessonNames = LESSON_FONT * view.k >= LABEL_MIN_PX;
  const fade = (n: MapNode) => ({
    opacity: dimmed(n) ? 0.25 : 1,
    transition: 'opacity 200ms',
  });

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex min-w-0 flex-col gap-2">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="toolbar"
          aria-label={t('map.toolbar')}
        >
          <button
            type="button"
            className="btn px-2 py-1"
            onClick={() => zoomBy(1.3)}
            aria-label={t('map.zoomIn')}
            title={t('map.zoomIn')}
          >
            <Icon name="plus" size={16} />
          </button>
          <button
            type="button"
            className="btn px-2 py-1"
            onClick={() => zoomBy(1 / 1.3)}
            aria-label={t('map.zoomOut')}
            title={t('map.zoomOut')}
          >
            <Icon name="minus" size={16} />
          </button>
          <button type="button" className="btn py-1 text-xs" onClick={fit}>
            {t('map.fit')}
          </button>
          <button
            type="button"
            className={`btn py-1 text-xs ${showAll ? 'border-accent text-accent' : ''}`}
            aria-pressed={showAll}
            onClick={() => setShowAll((v) => !v)}
          >
            {t('map.showLessons')}
          </button>
          <button
            type="button"
            className={`btn py-1 text-xs ${showRelated ? 'border-accent text-accent' : ''}`}
            aria-pressed={showRelated}
            onClick={() => setParam('related', showRelated ? '0' : null)}
          >
            {t('map.related')}
          </button>
          <ul
            className="m-0 ml-auto flex list-none flex-wrap items-center gap-3 p-0 text-xs text-muted"
            aria-label={t('map.legend')}
          >
            <LegendItem color="rgb(var(--warn))" label={t('map.legend.prereq')} />
            <LegendItem color="rgb(var(--accent))" label={t('map.legend.next')} />
            <LegendItem color="rgb(var(--muted))" dash label={t('map.legend.related')} />
          </ul>
        </div>
        <p id={hintId} className="m-0 text-xs text-muted">
          {t('map.hint')}
        </p>
        {/* Announce only the selected name; the detail panel itself is not a live region. */}
        <p className="sr-only" aria-live="polite">
          {selected?.kind === 'lesson'
            ? lessonLabel(selected).aria
            : selected?.kind === 'chapter'
              ? chapterLabel(selected)
              : ''}
        </p>
        <div className="relative">
          <svg
            ref={svgRef}
            role="group"
            aria-label={t('map.label')}
            aria-describedby={hintId}
            className="card h-[65vh] min-h-[360px] w-full touch-none select-none lg:h-[75vh]"
            onKeyDown={onKeyDown}
          >
            <defs>
              {(['pre', 'next'] as const).map((k) => (
                <marker
                  key={k}
                  id={`${markerId}-${k}`}
                  viewBox="0 0 10 10"
                  refX="25"
                  refY="5"
                  markerWidth="9"
                  markerHeight="9"
                  markerUnits="userSpaceOnUse"
                  orient="auto-start-reverse"
                >
                  <path d="M0,0 L10,5 L0,10 z" fill={EDGE_STYLE[k].stroke} />
                </marker>
              ))}
            </defs>
            <g
              style={{
                transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
                transition: animate ? 'transform 300ms ease-out' : undefined,
              }}
            >
              {/* Chapter-level overview, beneath the tree so the center stays readable */}
              <g fill="none">{edges.filter((e) => e.kind === 'overview').map(renderEdge)}</g>

              {/* Tree branches */}
              <g fill="none" style={{ opacity: selected ? 0.35 : 1, transition: 'opacity 200ms' }}>
                {layout.parts.map((p) => (
                  <path
                    key={p.key}
                    d={branchPath(layout.root, p)}
                    stroke={partColor(p.partIndex, 0.6)}
                    strokeWidth={4}
                  />
                ))}
                {layout.chapters.map((c) => (
                  <path
                    key={c.key}
                    d={branchPath(layout.nodes.get(c.parent!)!, c)}
                    stroke={partColor(c.partIndex, 0.55)}
                    strokeWidth={2.5}
                  />
                ))}
                {shownLessons.map((l) => (
                  <path
                    key={l.key}
                    d={branchPath(layout.nodes.get(l.parent!)!, l)}
                    stroke={partColor(l.partIndex, 0.45)}
                    strokeWidth={1.2}
                  />
                ))}
              </g>

              {/* Relations of the selection, above the tree */}
              <g fill="none">{edges.filter((e) => e.kind !== 'overview').map(renderEdge)}</g>

              {/* Root */}
              <g aria-hidden>
                <circle
                  r={36}
                  fill="rgb(var(--surface-2))"
                  stroke="rgb(var(--border))"
                  strokeWidth={2}
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-text text-[13px] font-bold"
                >
                  {t('map.root')}
                </text>
              </g>

              {/* Parts (labels only, not selectable) */}
              {layout.parts.map((p) => {
                const lt = labelTransform(p, 12);
                return (
                  <g key={p.key} style={fade(p)} aria-hidden>
                    <circle cx={p.x} cy={p.y} r={7} fill={partColor(p.partIndex)} />
                    <text
                      transform={lt.transform}
                      textAnchor={lt.anchor}
                      dominantBaseline="central"
                      className="fill-text text-[15px] font-bold"
                      style={halo}
                    >
                      {tl(PARTS[p.partIndex]!.title)}
                    </text>
                  </g>
                );
              })}

              {/* Chapters */}
              {layout.chapters.map((c) => {
                const lt = labelTransform(c, 15);
                const info = chapterById(c.chapterId!);
                const title = info ? tl(info.title) : c.chapterId!;
                const number = info?.number ?? '';
                const isSel = selected?.key === c.key;
                return (
                  <g
                    key={c.key}
                    {...nodeProps(c.key, `${t('map.chapterN', { n: number })} ${title}`)}
                    style={fade(c)}
                  >
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r={isSel ? 12 : 9}
                      fill={partColor(c.partIndex)}
                      stroke={isSel ? 'rgb(var(--text))' : 'rgb(var(--surface))'}
                      strokeWidth={isSel ? 3 : 2}
                    />
                    <text
                      transform={lt.transform}
                      textAnchor={lt.anchor}
                      dominantBaseline="central"
                      className={`fill-text text-[13px] ${isSel ? 'font-bold' : 'font-semibold'}`}
                      style={halo}
                    >
                      <tspan className="font-mono fill-muted">{number}</tspan> {title}
                    </text>
                  </g>
                );
              })}

              {/* Lessons */}
              {shownLessons.map((n) => {
                const lt = labelTransform(n, 10);
                const lbl = lessonLabel(n);
                const isSel = selected?.key === n.key;
                const ring = passed.has(n.key)
                  ? 'rgb(var(--ok))'
                  : visited.has(n.key)
                    ? 'rgb(var(--accent))'
                    : 'rgb(var(--surface))';
                return (
                  <g key={n.key} {...nodeProps(n.key, lbl.aria)} style={fade(n)}>
                    <circle
                      cx={n.x}
                      cy={n.y}
                      r={isSel ? 7.5 : 5}
                      fill={partColor(n.partIndex)}
                      stroke={isSel ? 'rgb(var(--text))' : ring}
                      strokeWidth={isSel ? 2.5 : 2}
                    />
                    {(lessonNames || isSel || highlight.has(n.key)) && (
                      <text
                        transform={lt.transform}
                        textAnchor={lt.anchor}
                        dominantBaseline="central"
                        className={`fill-text text-[11px] ${isSel ? 'font-bold' : ''}`}
                        style={halo}
                      >
                        <tspan className="font-mono fill-muted">{lbl.number}</tspan> {lbl.title}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>
          {!lessonNames && shownLessons.length > 0 && (
            <p
              className="pointer-events-none absolute bottom-2 left-2 m-0 rounded-md bg-surface/90 px-2 py-1 text-xs text-muted"
              aria-hidden="true"
            >
              {t('map.namesHidden')}
            </p>
          )}
          {wheelHint && (
            <p
              className="pointer-events-none absolute inset-x-0 top-3 m-0 mx-auto w-fit rounded-md bg-text/80 px-3 py-1.5 text-sm text-bg"
              aria-hidden="true"
            >
              {t(/Mac|iPhone|iPad/.test(navigator.platform) ? 'map.wheelHintMac' : 'map.wheelHint')}
            </p>
          )}
        </div>
      </div>
      <div className="lg:sticky lg:top-16 lg:self-start">
        <MapDetailPanel
          selected={selected}
          relations={relations}
          chapterPrerequisites={chapterPre}
          chapterRelated={chapterRel}
          expanded={selected?.chapterId ? expanded.has(selected.chapterId) : false}
          visited={visited}
          passed={passed}
          onSelect={selectAndReveal}
          onToggleExpand={toggleExpand}
          onClear={clearSelection}
          expandDisabled={showAll}
          onBrowseChapter={browseChapter}
        />
      </div>
    </div>
  );
}

function LegendItem({ color, label, dash }: { color: string; label: string; dash?: boolean }) {
  return (
    <li className="flex items-center gap-1.5">
      <svg width="22" height="6" aria-hidden>
        <line
          x1="1"
          y1="3"
          x2="21"
          y2="3"
          stroke={color}
          strokeWidth="2.5"
          strokeDasharray={dash ? '4 3' : undefined}
        />
      </svg>
      {label}
    </li>
  );
}
