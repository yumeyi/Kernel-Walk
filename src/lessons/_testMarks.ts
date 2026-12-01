/** Test-only helper, kept apart from `_testkit.ts` so importing it does not load every lesson. */
/**
 * Marks defined in a code listing that no step of the given traces highlights. Lessons assert this is
 * empty so a renamed or split mark cannot leave a dead `//@tag` behind (pass `allow` for marks that
 * only user actions outside the presets reach).
 */
export function unusedMarks(
  code: { marks: Record<string, unknown> },
  traces: readonly (readonly { marks?: readonly string[] }[])[],
  allow: readonly string[] = [],
): string[] {
  const used = new Set(traces.flatMap((t) => t.flatMap((s) => s.marks ?? [])));
  return Object.keys(code.marks).filter((m) => !used.has(m) && !allow.includes(m));
}
