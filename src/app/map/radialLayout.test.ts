import { describe, expect, it } from 'vitest';
import { CHAPTERS, PARTS } from '@/lessons/parts';
import { LESSONS } from '@/lessons/registry';
import {
  branchPath,
  chapterKey,
  labelTransform,
  radialLayout,
  relationPath,
  RADIUS,
} from './radialLayout';

describe('radialLayout', () => {
  const layout = radialLayout(LESSONS);

  it('places every part, chapter and lesson exactly once', () => {
    expect(layout.parts).toHaveLength(PARTS.length);
    expect(layout.chapters).toHaveLength(CHAPTERS.length);
    expect(layout.lessons).toHaveLength(LESSONS.length);
    expect(layout.nodes.size).toBe(1 + PARTS.length + CHAPTERS.length + LESSONS.length);
    for (const n of layout.nodes.values()) {
      expect(Number.isFinite(n.x) && Number.isFinite(n.y), n.key).toBe(true);
      if (n.parent) expect(layout.nodes.get(n.parent), n.key).toBeDefined();
    }
  });

  it('is deterministic', () => {
    const again = radialLayout(LESSONS);
    expect([...again.nodes.values()]).toEqual([...layout.nodes.values()]);
  });

  it('keeps lessons in catalog order around the circle with room for a label each', () => {
    const angles = layout.lessons.map((n) => n.angle);
    for (let i = 1; i < angles.length; i++) {
      // Arc length between neighbors on the lesson ring must fit an 11px label line.
      expect((angles[i]! - angles[i - 1]!) * RADIUS.lesson).toBeGreaterThanOrEqual(14);
    }
    expect(angles.at(-1)! - angles[0]!).toBeLessThan(2 * Math.PI);
  });

  it('centers each chapter on its own lessons, and neighboring chapters do not collide', () => {
    for (const c of layout.chapters) {
      const own = layout.lessons.filter((l) => l.chapterId === c.chapterId).map((l) => l.angle);
      expect(c.angle).toBeGreaterThanOrEqual(Math.min(...own) - 1e-9);
      expect(c.angle).toBeLessThanOrEqual(Math.max(...own) + 1e-9);
    }
    for (let i = 1; i < layout.chapters.length; i++) {
      const gap = (layout.chapters[i]!.angle - layout.chapters[i - 1]!.angle) * RADIUS.chapter;
      expect(gap, layout.chapters[i]!.key).toBeGreaterThanOrEqual(16);
    }
  });

  it('produces valid SVG path data and readable label rotation', () => {
    const ch = layout.nodes.get(chapterKey('cpu-scheduling'))!;
    const lesson = layout.nodes.get('cpu-scheduler')!;
    expect(branchPath(ch, lesson)).toMatch(/^M-?[\d.]+,-?[\d.]+ C/);
    expect(relationPath(lesson, layout.lessons[0]!)).toMatch(/^M.* Q.* /);
    for (const n of layout.lessons) {
      const { transform } = labelTransform(n, 10);
      const deg = Number(/rotate\((-?[\d.]+)\)/.exec(transform)![1]);
      // Labels are never upside down: their rotation stays within ±90°.
      const normalized = ((((deg + 180) % 360) + 360) % 360) - 180;
      expect(Math.abs(normalized)).toBeLessThanOrEqual(90 + 1e-6);
    }
  });
});
