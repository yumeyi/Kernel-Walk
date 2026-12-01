export interface InlineSegment {
  text: string;
  code: boolean;
  bold: boolean;
  italic: boolean;
}

/**
 * `*emphasis*` outside code: the opening `*` must be followed by a non-space and the closing one
 * preceded by one, and neither may touch a word character on its outer side, so `a * b` and
 * `x*y` stay literal. `**` has already been taken out by the bold pass.
 */
const ITALIC = /(?<![\w*])\*(?=[^\s*])([^*]*?[^\s*])\*(?![\w*])/g;

function splitItalic(text: string): { text: string; italic: boolean }[] {
  const out: { text: string; italic: boolean }[] = [];
  let last = 0;
  for (const m of text.matchAll(ITALIC)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ text: text.slice(last, at), italic: false });
    out.push({ text: m[1]!, italic: true });
    last = at + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), italic: false });
  return out;
}

/**
 * Split a data string into `code` spans, `**bold**` runs and `*italic*` runs. Backticks win: `**`
 * or `*` inside a code span stays literal (`char **argv`), and an unclosed backtick or `**` is
 * kept as plain text.
 */
export function parseInline(text: string): InlineSegment[] {
  const tokens = text.split(/(`[^`]*`|\*\*)/);
  // With an odd number of markers the last `**` has no partner: leave it as text.
  const odd = tokens.filter((t) => t === '**').length % 2 === 1;
  const unpaired = odd ? tokens.lastIndexOf('**') : -1;
  const out: InlineSegment[] = [];
  const push = (seg: InlineSegment) => {
    const prev = out[out.length - 1];
    if (prev && !prev.code && !seg.code && prev.bold === seg.bold && prev.italic === seg.italic) {
      prev.text += seg.text;
    } else out.push(seg);
  };
  let bold = false;
  tokens.forEach((tok, i) => {
    if (tok === '') return;
    if (tok === '**' && i !== unpaired) {
      bold = !bold;
      return;
    }
    const code = tok.length >= 2 && tok.startsWith('`') && tok.endsWith('`');
    if (code) {
      push({ text: tok.slice(1, -1), code, bold, italic: false });
      return;
    }
    for (const part of splitItalic(tok))
      push({ text: part.text, code: false, bold, italic: part.italic });
  });
  return out;
}
