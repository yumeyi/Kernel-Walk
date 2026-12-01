export interface MarkedCode {
  code: string;
  /** mark name → 1-based line numbers */
  marks: Record<string, number[]>;
}

const MARK = /\s*\/\/@([\w,-]+)\s*$/;

/**
 * Source snippets tag lines with a trailing `//@name` (or `//@a,b`). The tag is stripped from the
 * displayed code and recorded so engines can refer to lines by name instead of number.
 */
export function parseMarkedCode(src: string): MarkedCode {
  const marks: Record<string, number[]> = {};
  const lines = src.replace(/^\n+|\s+$/g, '').split('\n');
  const out = lines.map((line, i) => {
    const m = MARK.exec(line);
    if (!m?.[1]) return line;
    for (const name of m[1].split(',')) (marks[name] ??= []).push(i + 1);
    return line.slice(0, m.index);
  });
  return { code: out.join('\n'), marks };
}

export function linesFor(code: MarkedCode, names: readonly string[] | undefined): number[] {
  if (!names) return [];
  return names.flatMap((n) => code.marks[n] ?? []);
}
