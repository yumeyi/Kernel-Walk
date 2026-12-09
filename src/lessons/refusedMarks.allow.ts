/**
 * Lessons whose refused steps (see `refusedMarks.test.ts`) may have an empty code highlight.
 * `keys`: refused keys that mark nothing on purpose, with the reason in a comment.
 * `pending`: the lesson-side fix is not done yet; the guard runs it with `it.fails`, so the entry
 * must go once the lesson is fixed. Do not add entries to make the guard pass (PREVENTION #19).
 */
export const REFUSED_MARKS_ALLOW: Record<string, { keys?: string[]; pending?: string }> = {};
