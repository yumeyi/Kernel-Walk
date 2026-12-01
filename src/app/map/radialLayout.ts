import { CHAPTERS, PARTS, type ChapterId } from '@/lessons/parts';
import type { LessonEntry } from '@/lessons/registry';

export type MapNodeKind = 'root' | 'part' | 'chapter' | 'lesson';

export interface MapNode {
  /** `root`, `part:<id>`, `ch:<id>` or the bare lesson id (lesson ids never contain a colon). */
  key: string;
  kind: MapNodeKind;
  parent: string | null;
  /** Radians; 0 points right, -π/2 points up (the first part starts at the top). */
  angle: number;
  r: number;
  x: number;
  y: number;
  /** 0-based index into PARTS (drives the --p1…--p8 color). */
  partIndex: number;
  chapterId?: ChapterId;
  lessonId?: string;
}

export interface MapLayout {
  nodes: ReadonlyMap<string, MapNode>;
  root: MapNode;
  parts: readonly MapNode[];
  chapters: readonly MapNode[];
  lessons: readonly MapNode[];
}

export const RADIUS = { part: 70, chapter: 300, lesson: 580 } as const;
/** Outermost extent including labels, for fitting the view. */
export const EXTENT = { chapters: 540, lessons: 860 } as const;

const PART_GAP = 1.5;
const CHAPTER_GAP = 0.6;

export const chapterKey = (id: string) => `ch:${id}`;
export const partKey = (id: string) => `part:${id}`;

function polar(r: number, angle: number) {
  return { x: r * Math.cos(angle), y: r * Math.sin(angle) };
}

/**
 * Deterministic radial course-map layout: OS at the center, then parts, chapters and lessons on
 * concentric rings. Every lesson gets an angular slot (with gaps between chapters and parts), and
 * parents sit at the middle of their children's span, so expanding or collapsing a chapter never
 * moves anything.
 */
export function radialLayout(lessons: readonly LessonEntry[]): MapLayout {
  type Slot = { chapter: ChapterId; lesson?: LessonEntry; at: number };
  const slots: Slot[] = [];
  let cursor = 0;
  for (const part of PARTS) {
    cursor += PART_GAP;
    for (const c of CHAPTERS.filter((ch) => ch.part.id === part.id)) {
      cursor += CHAPTER_GAP;
      const own = lessons.filter((l) => l.chapter.id === c.id);
      if (own.length === 0) {
        slots.push({ chapter: c.id, at: cursor + 0.5 });
        cursor += 1;
      }
      for (const l of own) {
        slots.push({ chapter: c.id, lesson: l, at: cursor + 0.5 });
        cursor += 1;
      }
    }
  }
  // Shift by half a part gap so the first part is centered on the gap at the top.
  const total = cursor;
  const angleOf = (at: number) => ((at - PART_GAP / 2) / total) * 2 * Math.PI - Math.PI / 2;

  const nodes = new Map<string, MapNode>();
  const root: MapNode = {
    key: 'root',
    kind: 'root',
    parent: null,
    angle: 0,
    r: 0,
    x: 0,
    y: 0,
    partIndex: -1,
  };
  nodes.set(root.key, root);

  const lessonNodes: MapNode[] = [];
  const chapterNodes: MapNode[] = [];
  const partNodes: MapNode[] = [];
  const mid = (xs: number[]) => (Math.min(...xs) + Math.max(...xs)) / 2;

  PARTS.forEach((part, pi) => {
    const chapterAngles: number[] = [];
    for (const c of CHAPTERS.filter((ch) => ch.part.id === part.id)) {
      const own = slots.filter((s) => s.chapter === c.id);
      const angles = own.map((s) => angleOf(s.at));
      const ca = mid(angles);
      chapterAngles.push(ca);
      chapterNodes.push({
        key: chapterKey(c.id),
        kind: 'chapter',
        parent: partKey(part.id),
        angle: ca,
        r: RADIUS.chapter,
        ...polar(RADIUS.chapter, ca),
        partIndex: pi,
        chapterId: c.id,
      });
      for (const s of own) {
        if (!s.lesson) continue;
        const a = angleOf(s.at);
        lessonNodes.push({
          key: s.lesson.meta.id,
          kind: 'lesson',
          parent: chapterKey(c.id),
          angle: a,
          r: RADIUS.lesson,
          ...polar(RADIUS.lesson, a),
          partIndex: pi,
          chapterId: c.id,
          lessonId: s.lesson.meta.id,
        });
      }
    }
    const pa = mid(chapterAngles);
    partNodes.push({
      key: partKey(part.id),
      kind: 'part',
      parent: 'root',
      angle: pa,
      r: RADIUS.part,
      ...polar(RADIUS.part, pa),
      partIndex: pi,
    });
  });
  for (const n of [...partNodes, ...chapterNodes, ...lessonNodes]) nodes.set(n.key, n);
  return { nodes, root, parts: partNodes, chapters: chapterNodes, lessons: lessonNodes };
}

const f = (n: number) => Math.round(n * 10) / 10;

/** Tree branch from a parent to a child: leaves the parent and enters the child radially. */
export function branchPath(a: MapNode, b: MapNode): string {
  const rm = (a.r + b.r) / 2;
  const c1 = a.kind === 'root' ? { x: 0, y: 0 } : polar(rm, a.angle);
  const c2 = polar(rm, b.angle);
  return `M${f(a.x)},${f(a.y)} C${f(c1.x)},${f(c1.y)} ${f(c2.x)},${f(c2.y)} ${f(b.x)},${f(b.y)}`;
}

/**
 * Relation curve between two nodes. The control point is pulled toward the center the further
 * apart the nodes are, so long relations bundle through the middle instead of crossing labels.
 */
export function relationPath(a: MapNode, b: MapNode): string {
  let d = Math.abs(a.angle - b.angle) % (2 * Math.PI);
  if (d > Math.PI) d = 2 * Math.PI - d;
  const pull = 0.1 + 0.65 * (1 - d / Math.PI);
  const cx = ((a.x + b.x) / 2) * pull;
  const cy = ((a.y + b.y) / 2) * pull;
  return `M${f(a.x)},${f(a.y)} Q${f(cx)},${f(cy)} ${f(b.x)},${f(b.y)}`;
}

/** Text placement for a radial label: rotated along the spoke, flipped on the left half so it reads left-to-right. */
export function labelTransform(n: MapNode, offset: number) {
  const deg = (n.angle * 180) / Math.PI;
  const left = Math.cos(n.angle) < 0;
  const p = polar(n.r + offset, n.angle);
  return {
    transform: `translate(${f(p.x)},${f(p.y)}) rotate(${f(left ? deg + 180 : deg)})`,
    anchor: left ? ('end' as const) : ('start' as const),
  };
}
