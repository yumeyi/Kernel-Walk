import type { Token } from './highlightC';

/**
 * How one highlighted source line is laid out in `CodePanel`:
 * - `code`: a line with no comment, or a comment inside code (rendered as-is, never wrapped).
 * - `trailing`: code followed by a trailing comment. The comment stays at its aligned column
 *   when it fits and otherwise drops, as a whole, onto its own visual line (indented by
 *   `wrapIndent`) instead of being clipped off the right edge of a narrow panel.
 * - `comment`: a comment-only line, wrapped with a hanging indent so long prose stays readable.
 */
export type LineLayout =
  | { kind: 'code'; tokens: Token[] }
  | {
      kind: 'trailing';
      code: Token[];
      /** The spaces between code and comment (kept, so aligned comments stay aligned). */
      gap: string;
      comment: Token[];
      /** Indent (in characters) of the comment when it wraps onto its own line. */
      wrapIndent: number;
    }
  | { kind: 'comment'; tokens: Token[]; indent: number };

const textOf = (tokens: readonly Token[]) => tokens.map((t) => t.text).join('');

/** Split `tokens` at character offset `at` (a token straddling the offset is cut in two). */
function splitAt(tokens: readonly Token[], at: number): [Token[], Token[]] {
  const left: Token[] = [];
  const right: Token[] = [];
  let pos = 0;
  for (const tk of tokens) {
    const end = pos + tk.text.length;
    if (end <= at) left.push(tk);
    else if (pos >= at) right.push(tk);
    else {
      left.push({ kind: tk.kind, text: tk.text.slice(0, at - pos) });
      right.push({ kind: tk.kind, text: tk.text.slice(at - pos) });
    }
    pos = end;
  }
  return [left, right];
}

export function layoutLine(tokens: readonly Token[]): LineLayout {
  const text = textOf(tokens);
  const indent = text.length - text.trimStart().length;

  // Find where the trailing run of comment (and whitespace) tokens begins.
  let k = tokens.length;
  while (k > 0) {
    const tk = tokens[k - 1]!;
    if (tk.kind === 'comment' || (tk.kind === 'plain' && tk.text.trim() === '')) k--;
    else break;
  }
  const hasComment = tokens.slice(k).some((t) => t.kind === 'comment');
  if (!hasComment) return { kind: 'code', tokens: [...tokens] };

  const before = textOf(tokens.slice(0, k));
  // Plain tokens may end in the padding spaces, so measure the code by its trimmed text.
  const codeEnd = before.trimEnd().length;
  if (codeEnd === 0 || before.trim() === '')
    return { kind: 'comment', tokens: [...tokens], indent };

  const [code, rest] = splitAt(tokens, codeEnd);
  const restText = textOf(rest);
  const gap = restText.length - restText.trimStart().length;
  const [, comment] = splitAt(rest, gap);
  return {
    kind: 'trailing',
    code,
    gap: restText.slice(0, gap),
    comment,
    // Deeper than the code it annotates, so a wrapped comment reads as a continuation.
    wrapIndent: indent + 4,
  };
}
