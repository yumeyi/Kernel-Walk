import { describe, expect, it } from 'vitest';
import { verify } from '../software-mutual-exclusion/engine';
import {
  ATTEMPT_IDS,
  ATTEMPTS,
  CASE_IDS,
  CASES,
  REQUIREMENT_IDS,
  REQUIREMENTS,
  SECTION_IDS,
  SECTIONS,
} from './model';

describe('critical-section model', () => {
  it('the table of attempts agrees with the exhaustive verifier of the software-solutions lesson', () => {
    for (const id of ATTEMPT_IDS) {
      const v = verify(id);
      expect(ATTEMPTS[id].mutex, `${id} mutual exclusion`).toBe(v.mutualExclusion === null);
      expect(ATTEMPTS[id].progress, `${id} progress`).toBe(v.progress === null);
    }
  });

  it('every id has an entry and non-empty text in both languages', () => {
    const texts = [
      ...SECTION_IDS.flatMap((i) => [SECTIONS[i].name, SECTIONS[i].detail]),
      ...REQUIREMENT_IDS.flatMap((i) => [
        REQUIREMENTS[i].name,
        REQUIREMENTS[i].rule,
        REQUIREMENTS[i].breaks,
      ]),
      ...ATTEMPT_IDS.flatMap((i) => [ATTEMPTS[i].name, ATTEMPTS[i].idea]),
      ...CASE_IDS.flatMap((i) => [CASES[i].title, CASES[i].detail]),
    ];
    for (const t of texts) {
      expect(t.en.trim()).not.toBe('');
      expect(t['zh-TW'].trim()).not.toBe('');
    }
  });

  it('exactly one of the disabling-interrupts cases works', () => {
    expect(CASE_IDS.filter((c) => CASES[c].works)).toEqual(['kernelUp']);
  });
});
