import { describe, expect, it } from 'vitest';
import en from '@/i18n/en.json';
import { ONE_SUFFIX, PLURAL_HEDGE_RE } from '@/i18n/locales';
import { dirOf, engines, lessonTraces } from './_testkit';

const stringModules = import.meta.glob<{ strings?: { en?: Record<string, string> } }>(
  ['./*/*/strings.ts', '!./_templates/**'],
  { eager: true },
);

/**
 * Lessons whose English strings still hedge a count with `(s)` (“{n} block(s)”). Write the plural
 * and add a `<key>.one` singular variant instead (CONTENT_GUIDE §2); `t` picks it when `n === 1`.
 * Remove a lesson from this list once it is converted — the test fails while a listed lesson no
 * longer offends, so the list can only shrink.
 */
const ALLOWED = new Set<string>([]);

/** Inline code (`strlen(s)`) is not prose. */
const prose = (s: string) => s.replace(/`[^`]*`/g, '');

const offenders = (en: Record<string, string>) =>
  Object.entries(en)
    .filter(([, v]) => PLURAL_HEDGE_RE.test(prose(v)))
    .map(([k]) => k);

describe('English lesson strings do not hedge counts with (s)', () => {
  const lessons = Object.entries(stringModules).map(([path, mod]) => ({
    id: path.slice(2, -'/strings.ts'.length),
    en: mod.strings?.en ?? {},
  }));

  it('only allow-listed lessons still use (s)', () => {
    const bad = lessons
      .filter((l) => !ALLOWED.has(l.id))
      .flatMap((l) => offenders(l.en).map((k) => `${l.id}: ${k}`));
    expect(bad).toEqual([]);
  });

  it('every allow-listed lesson still offends (remove it from ALLOWED once fixed)', () => {
    const stale = [...ALLOWED].filter(
      (id) => offenders(lessons.find((l) => l.id === id)?.en ?? {}).length === 0,
    );
    expect(stale).toEqual([]);
  });
});

/**
 * A count written as `{n}` before a plural noun (“{n} frames”, “{n} free blocks”) needs a `<key>.one`
 * variant, because `t` switches to it only for `n === 1` (Fix9: page-replacement “1 frames”). A
 * placeholder glued to a name (`P{n}`, `#{n}`) is not a count. A hand-made sibling key `<key>1` that
 * the view picks for one also counts. Where `n` can never be 1, list the key with the reason; stale
 * entries fail. Other placeholders (`{k} frames`) are not checked here: `.one` cannot follow them, so
 * write those sentences so that one still reads correctly.
 */
const N_NEVER_ONE: Record<string, string> = {
  'deadlocks/livelock banner.truncated': 'n is LIMITS.maxTicks',
  'deadlocks/livelock banner.truncatedOne': 'n is LIMITS.maxTicks',
  'deadlocks/livelock banner.truncatedHolds': 'n is LIMITS.maxTicks',
  'fs-implementation/allocation-methods disk.label': 'n is DISK.blocks',
  'fs-implementation/cow-log-structured-fs cow.maxSnap': 'n is LIMITS.maxSnapshots (4)',
  'fs-implementation/cow-log-structured-fs cow.write':
    'n is the copied leaf-to-root path, at least 3 blocks in the fixed two-level tree',
  'fs-implementation/cow-log-structured-fs seg.totalSlots': 'n is LIMITS.segments × perSegment',
  'fs-implementation/fs-open-read-path step.copy': 'n is READ_SIZE',
  'fs-implementation/inode svg.levels': 'n is 2 or 3 (double and triple indirect)',
  'fs-interface/open-file-tables step.maxproc': 'n is LIMITS.maxProcs',
  'mass-storage/error-detection flips.full': 'shown only when MAX_FLIPS (4) bits are flipped',
  'mass-storage/raid step.start': 'every DISK_RANGE starts at 2 or more',
  'memory-basics/linking-loading static.done': 'n is always 2 (two statically linked programs)',
  'paging/hierarchical-paging split': 'every scenario has at least two levels',
  'paging/hierarchical-paging split.huge': 'a huge page still leaves at least two levels',
  'paging/paging-translation in.pageSize': 'n is 2^offsetBits and minOffsetBits is at least 1',
  'processes/scheduling-queues no.jobsFull': 'n is LIMITS.maxJobs (8)',
  'processes/scheduling-queues no.memoryFull': 'n is LIMITS.memory (3)',
  'protection/protection-domains step.depth': 'n is LIMITS.maxDepth',
  'security/authentication step.init': 'n is ACCOUNTS.length',
  'security/authentication step.plain': 'n is ACCOUNTS.length',
  'security/authentication step.tableBuild': 'n is DICTIONARY.length',
};

/** `{n}` (not glued to a name) followed by an optional word and a plural noun. */
const N_COUNT_RE = /(?<![\w#$.])\{n\}[ \u00a0]+(?:[a-z-]+ )?([a-z-]*[a-z]s)\b/g;
/** Words ending in s that are not plural nouns. */
const NOT_PLURAL = /^(is|was|has|does|as|its|this|plus|less|ms|ns|us|yes)$|(ss|us|is)$/;

export function countsWithoutOne(id: string, table: Record<string, string>): string[] {
  return Object.entries(table)
    .filter(([k]) => !k.endsWith(ONE_SUFFIX) && !(k + ONE_SUFFIX in table) && !(k + '1' in table))
    .filter(([, v]) => [...prose(v).matchAll(N_COUNT_RE)].some((m) => !NOT_PLURAL.test(m[1]!)))
    .map(([k]) => `${id} ${k}`);
}

describe('English counts in {n} have a singular variant', () => {
  const found = [
    ...countsWithoutOne('ui', en as Record<string, string>),
    ...Object.entries(stringModules).flatMap(([path, mod]) =>
      countsWithoutOne(path.slice(2, -'/strings.ts'.length), mod.strings?.en ?? {}),
    ),
  ];

  it('every “{n} <plural>” string has `<key>.one`, or a reason why n is never 1', () => {
    expect(found.filter((k) => !(k in N_NEVER_ONE))).toEqual([]);
  });

  it('the exception list has no stale entries', () => {
    expect(Object.keys(N_NEVER_ONE).filter((k) => !found.includes(k))).toEqual([]);
  });

  it('the check reads counts, not names or verbs', () => {
    const t = {
      a: 'Memory has {n} empty frames.',
      b: 'P{n} waits for #{n}',
      c: '{n} is free; {n} ms',
      d: '{n} blocks',
      'd.one': '1 block',
      e: '{n} hits',
      e1: '1 hit',
    };
    expect(countsWithoutOne('t', t)).toEqual(['t a']);
  });
});

/**
 * Fix16 C6 (L-U05-01/02, L-U11-06, L-U21-01/03, L-U27-03 …): a sentence written for many reads wrong
 * when the count is one. On every step of every engine trace (see `lessonTraces`) where `n` is 1 or
 * a list parameter holds one item:
 * - zh must not say 它們／這些／那些／他們 (zh has no `.one`: write the sentence without the pronoun);
 * - en must not say they／their／them／these／those (give the key a `.one` variant, or let the
 *   engine pick another key for one, e.g. `bully.electionOne`).
 * Only parameters the shown template uses count, and `<key>.one` is checked when `t` would show it.
 * Lessons still to fix run with it.fails (pending, by group); a fixed lesson makes that fail.
 */
const ZH_PLURAL = /它們|這些|那些|他們/;
const EN_PLURAL = /\b(they|their|them|these|those)\b/i;

const PLURAL_PENDING: Record<string, string> = {};

/** Keys whose plural pronoun refers to something else than the one counted item (with the reason). */
const PLURAL_OK: Record<string, string[]> = {
  // “combine their results” / 合併它們的結果: the two halves of each join, not the join steps
  'threads/implicit-threading': ['en tick.startJoin', 'zh tick.startJoin'],
};

/** The template `t` shows (`<key>.one` when n is 1 and the locale has it), if it counts one. */
function oneTemplate(table: Record<string, string>, key: string, params: Record<string, unknown>) {
  const tpl = (params.n === 1 && table[key + ONE_SUFFIX]) || table[key] || '';
  const used = new Set([...tpl.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!));
  const one =
    (used.has('n') && params.n === 1) ||
    [...used].some((k) => Array.isArray(params[k]) && (params[k] as unknown[]).length === 1);
  return one ? prose(tpl) : null;
}

function pluralForOne(dir: string, raw = false): string[] {
  const lesson = lessonTraces(dir);
  if (!lesson) return [];
  const { en, 'zh-TW': zh } = lesson.strings;
  const bad = new Set<string>();
  for (const trace of lesson.traces())
    for (const s of trace) {
      const { key } = s.narration;
      const params = (s.narration.params ?? {}) as Record<string, unknown>;
      if (ZH_PLURAL.test(oneTemplate(zh, key, params) ?? '')) bad.add(`zh ${key}`);
      if (EN_PLURAL.test(oneTemplate(en, key, params) ?? '')) bad.add(`en ${key}`);
    }
  const ok = raw ? [] : (PLURAL_OK[dir.slice(2)] ?? []);
  return [...bad].filter((k) => !ok.includes(k)).sort();
}

describe('a sentence for many does not describe one', () => {
  for (const path of Object.keys(engines)) {
    const dir = dirOf(path);
    const id = dir.slice(2);
    if (id in PLURAL_PENDING)
      it.fails(`${id} (pending)`, () => expect(pluralForOne(dir)).toEqual([]));
    else it(id, () => expect(pluralForOne(dir)).toEqual([]));
  }
  it('the exceptions are not stale', () => {
    for (const [id, keys] of Object.entries(PLURAL_OK))
      expect(pluralForOne(`./${id}`, true)).toEqual(expect.arrayContaining(keys));
  });
});
