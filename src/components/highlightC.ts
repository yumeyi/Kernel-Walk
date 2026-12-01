export type CodeLang = 'c' | 'asm' | 'plain';

export type TokenKind =
  'keyword' | 'type' | 'number' | 'string' | 'comment' | 'preproc' | 'fn' | 'plain';

export interface Token {
  kind: TokenKind;
  text: string;
}

const KEYWORDS = new Set(
  'if else while for do return break continue switch case default goto sizeof struct union enum typedef static const volatile extern inline restrict _Thread_local _Atomic _Static_assert NULL true false'.split(
    ' ',
  ),
);
const TYPES = new Set(
  'void int char long short unsigned signed float double bool size_t ssize_t pid_t off_t mode_t uintptr_t int32_t uint8_t uint16_t uint32_t uint64_t int64_t pthread_t pthread_mutex_t pthread_cond_t sem_t'.split(
    ' ',
  ),
);

const RE =
  /(\/\/.*$|\/\*.*?\*\/)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)(?=\s*\()|([A-Za-z_]\w*)/g;

const PREPROC_RE = /^(\s*#\s*[a-zA-Z_]\w*)(.*)$/;

/** Tokenizes a single C code fragment (assuming not inside a multi-line block comment). */
function tokenizeFragment(line: string): Token[] {
  const out: Token[] = [];
  let last = 0;

  // Handle leading preprocessor directives such as #include <...> or #define FOO ...
  const pre = PREPROC_RE.exec(line);
  if (pre) {
    out.push({ kind: 'preproc', text: pre[1]! });
    const rest = pre[2]!;
    if (rest) {
      // Highlight <header.h> in #include lines as string literal, otherwise tokenize normally.
      const inc = /^(\s*)(<[^>]+>)(.*)$/.exec(rest);
      if (pre[1]!.includes('include') && inc) {
        if (inc[1]) out.push({ kind: 'plain', text: inc[1] });
        out.push({ kind: 'string', text: inc[2]! });
        if (inc[3]) out.push(...tokenizeFragment(inc[3]));
        return out;
      }
      out.push(...tokenizeFragment(rest));
    }
    return out;
  }

  for (const m of line.matchAll(RE)) {
    const start = m.index ?? 0;
    if (start > last) out.push({ kind: 'plain', text: line.slice(last, start) });
    const text = m[0];
    let kind: TokenKind = 'plain';
    if (m[1]) kind = 'comment';
    else if (m[2]) kind = 'string';
    else if (m[3]) kind = 'number';
    else if (m[4]) kind = KEYWORDS.has(text) ? 'keyword' : 'fn';
    else if (m[5]) kind = KEYWORDS.has(text) ? 'keyword' : TYPES.has(text) ? 'type' : 'plain';
    out.push({ kind, text });
    last = start + text.length;
  }
  if (last < line.length) out.push({ kind: 'plain', text: line.slice(last) });
  return out;
}

/** Minimal single-line C tokenizer — kept for convenience and unit tests. */
export function tokenizeC(line: string): Token[] {
  return tokenizeCLines(line)[0] ?? [];
}

/**
 * Minimal multi-line C tokenizer that tracks `/* ... * /` block comments across lines —
 * enough for teaching snippets without adding a syntax-highlighting dependency.
 */
export function tokenizeCLines(src: string): Token[][] {
  let inBlock = false;
  return src.split('\n').map((line) => {
    const out: Token[] = [];
    let i = 0;
    while (i < line.length) {
      if (inBlock) {
        const end = line.indexOf('*/', i);
        if (end < 0) {
          out.push({ kind: 'comment', text: line.slice(i) });
          break;
        }
        out.push({ kind: 'comment', text: line.slice(i, end + 2) });
        i = end + 2;
        inBlock = false;
        continue;
      }

      // Scan forward for a block comment opener `/*` that isn't inside a string or `//` comment.
      let open = -1;
      let quote: string | null = null;
      for (let j = i; j < line.length; j++) {
        const ch = line[j]!;
        if (quote) {
          if (ch === '\\') j++;
          else if (ch === quote) quote = null;
          continue;
        }
        if (ch === '"' || ch === "'") {
          quote = ch;
        } else if (ch === '/' && line[j + 1] === '/') {
          break; // rest of line is a line comment
        } else if (ch === '/' && line[j + 1] === '*') {
          open = j;
          break;
        }
      }

      if (open < 0) {
        out.push(...tokenizeFragment(line.slice(i)));
        break;
      }
      if (open > i) out.push(...tokenizeFragment(line.slice(i, open)));
      const close = line.indexOf('*/', open + 2);
      if (close < 0) {
        out.push({ kind: 'comment', text: line.slice(open) });
        inBlock = true;
        break;
      }
      out.push({ kind: 'comment', text: line.slice(open, close + 2) });
      i = close + 2;
    }
    return out;
  });
}

const ASM_RE =
  /(;.*$|#.*$|\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b0x[0-9a-fA-F]+\b|\$?-?\b\d+\b)|(%[a-zA-Z0-9]+|\b(?:r(?:ax|bx|cx|dx|si|di|bp|sp|ip|8|9|10|11|12|13|14|15)|e(?:ax|bx|cx|dx|si|di|bp|sp|ip)|cs|ds|es|ss|cr[0-4])\b)|(\.[A-Za-z_]\w*)|([A-Za-z_]\w*:)|(\b[A-Za-z_]\w*\b)/g;

const ASM_MNEMONICS = new Set(
  'mov movq movl lea push pop add sub cmp test jmp je jne jz jnz jg jge jl jle jae jb call ret iret iretq int syscall sysret sysretq swapgs cli sti hlt nop xor and or shl shr xchg lock cmpxchg mfence lfence sfence invlpg rdmsr wrmsr'.split(
    ' ',
  ),
);

/** Minimal assembly highlighter (AT&T and Intel x86/x86-64 syntax) for syscall/overflow lessons. */
export function tokenizeAsmLines(src: string): Token[][] {
  return src.split('\n').map((line) => {
    const out: Token[] = [];
    let last = 0;
    for (const m of line.matchAll(ASM_RE)) {
      const start = m.index ?? 0;
      if (start > last) out.push({ kind: 'plain', text: line.slice(last, start) });
      const text = m[0];
      let kind: TokenKind = 'plain';
      if (m[1]) kind = 'comment';
      else if (m[2]) kind = 'string';
      else if (m[3]) kind = 'number';
      else if (m[4]) kind = 'type';
      else if (m[5]) kind = 'preproc';
      else if (m[6]) kind = 'fn';
      else if (m[7]) kind = ASM_MNEMONICS.has(text.toLowerCase()) ? 'keyword' : 'plain';
      out.push({ kind, text });
      last = start + text.length;
    }
    if (last < line.length) out.push({ kind: 'plain', text: line.slice(last) });
    return out;
  });
}

/** Dispatch multi-line syntax tokenization by language mode. */
export function tokenizeLines(src: string, lang: CodeLang = 'c'): Token[][] {
  if (lang === 'asm') return tokenizeAsmLines(src);
  if (lang === 'plain') {
    return src.split('\n').map((line) => (line ? [{ kind: 'plain', text: line }] : []));
  }
  return tokenizeCLines(src);
}
