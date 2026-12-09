import { describe, expect, it } from 'vitest';
import { dirOf, engines, lessonTraces } from './_testkit';
import { REFUSED_MARKS_ALLOW } from './refusedMarks.allow';

/**
 * Fix16 C3: a refused request still runs code — the check that refuses it. A step whose narration
 * says so (a `no.` / `refused` / `denied` … key, or English text starting “Refused” / “Rejected” /
 * “Denied”) must mark that check in the code panel; an empty
 * highlight reads as "nothing ran" (scheduling-queues, kernel-modules). Lessons that have a real
 * reason for an empty highlight, or whose fix is pending, are in `refusedMarks.allow.ts`.
 */
const REFUSED_KEY = /(^|\.)no\.|refus|denied|deny|reject/i;
const REFUSED_TEXT = /^(Refused|Rejected|Denied)\b/;

/** A refused step: its key says so, or its English narration starts with “Refused” and the like. */
const isRefused = (key: string, en: Record<string, string>) =>
  REFUSED_KEY.test(key) || REFUSED_TEXT.test(en[key] ?? '');

const found: Record<string, string[]> = {};

describe('a refused step marks the check that refused it', () => {
  for (const path of Object.keys(engines)) {
    const id = dirOf(path).slice(2);
    const lesson = lessonTraces(dirOf(path));
    if (!lesson) continue;

    const run = () => {
      const bad = new Set<string>();
      for (const trace of lesson.traces())
        for (const s of trace) {
          const key = s.narration.key;
          if (isRefused(key, lesson.strings.en) && (s.marks ?? []).length === 0) bad.add(key);
        }
      found[id] = [...bad].sort();
      return found[id];
    };

    const allow = REFUSED_MARKS_ALLOW[id];
    if (allow?.pending)
      // Still failing: once the lesson is fixed this fails too, and its entry must go.
      it.fails(`${id} (pending)`, () => expect(run()).toEqual([]));
    else
      it(id, () => {
        expect(run().filter((k) => !(allow?.keys ?? []).includes(k))).toEqual([]);
      });
  }

  it('the allow-list names only lessons with an engine', () => {
    const ids = Object.keys(engines).map((p) => dirOf(p).slice(2));
    for (const id of Object.keys(REFUSED_MARKS_ALLOW)) expect(ids).toContain(id);
  });
});
