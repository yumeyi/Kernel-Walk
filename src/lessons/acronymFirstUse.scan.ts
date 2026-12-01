import { GLOSSARY } from '@/i18n/glossary';

/**
 * Scanner for acronyms that a lesson page uses before (or without) spelling them out
 * (CONTENT_GUIDE §2: an acronym's first use in `content` and, separately, in `conventions` gives its
 * full name). Fix7–Fix9 found these one lesson at a time in 41 commits; the test runs this scanner
 * on every page.
 */

export type Locale = 'en' | 'zh-TW';

/** Words every reader of the course knows, units, and placeholders: never expanded. */
export const COMMON = new Set(
  (
    'CPU OS RAM ROM USB API ID OK URL PC KB MB GB TB PB KIB MIB GIB TIB GHZ MHZ HZ ' +
    'AM PM UTC ASCII UTF IO TCP UDP IP HTTP HTTPS DNS JSON SQL GUI UI CD SD SSH'
  ).split(' '),
);

/**
 * Proper names that are not read as an abbreviation of a concept: products, companies, standards
 * bodies, file systems, instruction sets, protocol message names written in capitals.
 */
export const NAMES = new Set<string>(
  [
    // operating systems, standards, companies, products
    'POSIX UNIX BSD NT XNU QNX MINIX VMS MULTICS GNU GPL IBM AMD HP AWS QEMU KVM CUPS CORBA DCOM',
    // file systems and storage systems
    'NTFS XFS ZFS APFS HFS FAT32 WAFL AFS NFS HDFS RADOS FUSE',
    // instruction sets and processor families
    'ARM ARM64 SPARC MIPS VAX PA POWER LITTLE',
    // registers and fields named by their letters
    'CR3 FS GS FLAGS',
    // kernel allocators and algorithms whose name is a word
    'SLAB SLUB SLOB SCAN LOOK OPT',
    // constants and message names written as in the protocol or API
    'EIO EINVAL SIGKILL SIGUSR1 SYN REQUEST GRANT RELEASE ELECTION COORDINATOR TOKEN',
    // Windows priority classes and releases, x86 exception mnemonics (#NP, #GP), Galois-field notation
    'NORMAL HIGH OSR2 NP GP GF',
    // not abbreviations: a value sequence (A, then B, then A) and the ATA command name
    'ABA TRIM',
    // x86 port instructions, HTTP methods, signal and errno names, words in capitals for emphasis
    'IN OUT PUT POST SIGTERM SIGPIPE EAGAIN AND NOT ONLY',
    // other
    'MS III QR',
    // names written with capitals: products, platforms and features (Fix10)
    'RISC-V MS-DOS ESXi iOS AMD-V VMBus SUSE GCC POWER9 OR NULL GRUB PA-RISC IA-32 CRI-O iSCSI CAL CPUID RAID-Z',
    // algorithm, protocol and organization names (Fix10 D6): spelled as names, not glossed
    'AES SHA AES-GCM SHA-256 ChaCha20 RSA QUIC gRPC JSON-RPC NIST OWASP FIDO2 MCS MESIF MOESI RFC',
  ]
    .join(' ')
    .split(' '),
);

/** Text of `<Term … />` as the page shows it (Term.tsx), so a glossary expansion counts. */
function renderTerm(attrs: string, locale: Locale): string {
  const id = /\bid="([^"]+)"/.exec(attrs)?.[1];
  const entry = id ? GLOSSARY[id] : undefined;
  if (!entry) return '';
  const text = entry[locale];
  if (locale === 'en' || !/\bfirst\b/.test(attrs)) return text;
  const also = /\balso="([^"]+)"/.exec(attrs)?.[1];
  const note = entry.zhGloss ?? (text === entry.en ? '' : entry.en);
  const inside = [note, also].filter(Boolean).join('，');
  return inside && !text.includes('（') ? `${text}（${inside}）` : text;
}

/** Page text: code, imports, headings, tags, emphasis and link targets removed; `<Term>` rendered. */
export function pageText(mdx: string, locale: Locale): string {
  return (
    mdx
      .replace(/```[\s\S]*?```/g, '')
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
      .replace(/^(import|export) .*$/gm, '')
      .replace(/^#{1,6} .*$/gm, '')
      .replace(/`[^`]*`/g, '')
      .replace(/<Term\b([^>]*)\/>/g, (_, a: string) => renderTerm(a, locale))
      // a lesson link's text is the lesson's title, a UI label like 「…」
      .replace(/<LessonLink\b[^>]*>([\s\S]*?)<\/LessonLink>/g, '「$1」')
      .replace(/<\/?[A-Za-z][^>]*>/g, '')
      .replace(/\]\([^)]*\)/g, ']')
      .replace(/\*+/g, '')
  );
}

/**
 * An acronym: two or more capitals (digits allowed), an optional plural s/es. Mixed-case acronyms
 * count too (NVMe, PCIe, SoC, vCPU, APICv): one lower-case letter before, inside or after the
 * capitals. An all-capital hyphenated compound (MSI-X, SEC-DED) is one acronym. A name hyphenated
 * with a word (RISC-V, VT-x, NUMA-aware) is not a use of the bare acronym, but a word-prefixed one
 * (cold-TLB, non-PIE) is; so is an acronym next to a slash (RSS/MSI-X, NVMe/TCP).
 */
const ACRONYM_RE =
  /(?<![\p{L}\p{N}_.#])(?<![A-Z0-9]-)((?:[a-z]?[A-Z][A-Z0-9]*[a-z]?[A-Z][A-Z0-9]*[a-rt-z]?|[A-Z][A-Z0-9]*[A-Z][A-Z0-9]*)(?:-[A-Z0-9]+)*)(?:e?s)?(?![\p{L}\p{N}_]|-[\p{L}\p{N}])/gu;

/** Mixed-case tokens that are words or units, not acronyms. */
const MIXED_WORDS = /^(?:[A-Z][a-z][A-Z]|[a-z][A-Z][a-z])$/;

/**
 * True if `words` spell `acronym`: its first letter is a word's initial and at least half of its
 * letters are word initials (an all-capital word such as ATA in “Serial ATA” gives all its letters).
 * “pipes, shared memory” does not spell IPC; “since 6.6” does not spell EEVDF.
 */
export function spells(words: string, acronym: string, skipStop = true): boolean {
  const letters = acronym.toLowerCase().replace(/[^a-z]/g, '');
  // function words do not give letters (“only a fraction of a percent for FIFO” does not spell it)
  const tokens = (words.match(/[A-Za-z]+/g) ?? []).filter(
    (w) => !skipStop || !STOP.has(w.toLowerCase()),
  );
  // a word starting “ex” may give X (XOR: eXclusive OR, MSI-X: eXtended)
  const initials = tokens.flatMap((w) =>
    /^[A-Z]{2,}[a-z]?$/.test(w)
      ? [...w.toLowerCase()]
      : /^ex/i.test(w)
        ? ['e', 'x']
        : [w[0]!.toLowerCase()],
  );
  if (!letters || !initials.includes(letters[0]!)) return false;
  const pool = [...initials];
  let hit = 0;
  for (const c of letters) {
    const k = pool.indexOf(c);
    if (k >= 0) {
      hit++;
      pool.splice(k, 1);
    }
  }
  return hit * 2 >= letters.length;
}

const STOP = new Set('a an the of for to in on and or only with by at as from per'.split(' '));

/** A parenthesis or the words before one give a full name: Chinese text, or words that spell it. */
const givesName = (words: string, acronym: string) =>
  /\p{Script=Han}/u.test(words) || spells(words, acronym);

/** True inside a quoted UI label (「…」, “…”), which CONTENT_GUIDE §2 says is never annotated. */
function inLabel(text: string, at: number): boolean {
  const para = text.slice(text.lastIndexOf('\n\n', at) + 1, at);
  const open = (o: string, c: string) => para.split(o).length > para.split(c).length;
  return open('「', '」') || open('“', '”');
}

/**
 * True if the acronym at [start, end) is spelled out next to it: `ACR (full name …)`, or
 * `full name (ACR)` / `（全名，ACR）`, where ACR closes the parenthesis. An acronym that merely sits
 * inside some parenthesis (“(a DMA buffer, …)”, “(see Linux CFS)”) is not spelled out.
 */
function expandedAt(text: string, start: number, end: number, acronym: string): boolean {
  const after = /^\s?[（(]([^()（）]*)/.exec(text.slice(end));
  // `ACR (full name)`: the first clause of the parentheses must name it, not hold an option or a number
  if (after) {
    // the first clause names it, or the whole parenthesis does (“first in, first out”)
    const clause = after[1]!.split(/[,;:，；：、]/)[0]!;
    const whole = after[1]!.split(/[;；]/)[0]!;
    if (!clause.includes(acronym) && givesName(clause, acronym)) return true;
    if (!whole.includes(acronym) && spells(whole, acronym, false)) return true;
  }
  // `ACR being short for full name`, 「ACR 是 full name 的縮寫」
  const shortFor = /^\s*(?:(?:being|is) short for|stands for|是)\s+([A-Za-z][A-Za-z -]+)/.exec(
    text.slice(end),
  );
  if (shortFor && spells(shortFor[1]!, acronym, false)) return true;
  // `full name — ACR`
  const dash = /([^.。;；:：\n(（)）]*?)\s[—–]\s$/.exec(text.slice(Math.max(0, start - 80), start));
  if (dash && spells(dash[1]!.split(/\s+/).slice(-8).join(' '), acronym)) return true;
  // `（ACR，full name）` right after an opening parenthesis
  const lead = /^\s?[,，:：]\s?([^()（）,，;；]*)/.exec(text.slice(end));
  if (lead && /[(（]\s?$/.test(text.slice(0, start)) && givesName(lead[1]!, acronym)) return true;
  if (!/^\s*[)）]/.test(text.slice(end))) return false;
  const open = Math.max(text.lastIndexOf('(', start), text.lastIndexOf('（', start));
  if (open < 0 || /[)）\n]/.test(text.slice(open + 1, start))) return false;
  const inside = text.slice(open + 1, start).replace(/[,，、\s]+$/, '');
  if (inside) return givesName(inside, acronym);
  const before = text
    .slice(Math.max(0, open - 80), open)
    .split(/[.。;；:：\n]/)
    .pop()!;
  return givesName(before.split(/\s+/).slice(-8).join(' '), acronym);
}

/**
 * A label that contains the acronym, followed shortly by `(ACR: full name)`:
 * `**GPU cores** (GPU: graphics processing unit)` keeps the parentheses out of the bold text.
 */
function definedAfter(text: string, acronym: string, end: number): boolean {
  return new RegExp(String.raw`^[^\n]{0,60}?[（(][^()（）\n]*\b${acronym}[:：]`).test(
    text.slice(end),
  );
}

/**
 * `ACR word (full name …)`: a compound glossed as a whole, whose parenthesis spells the acronym with
 * its initials (“RAII lock guards (resource acquisition is initialization: …)”, 「OOM killer
 * （out-of-memory killer，…）」). A parenthesis about the other word (「NAND 快閃記憶體（flash
 * memory）」) does not count.
 */
function compoundGlossed(text: string, acronym: string, end: number): boolean {
  const m = /^ ?[\p{L}\p{N}-]+(?: [\p{L}\p{N}-]+)? ?[（(]([^()（）\n]*)/u.exec(text.slice(end));
  if (!m) return false;
  const initials = (m[1]!.match(/[A-Za-z]+/g) ?? []).map((w) => w[0]!.toLowerCase()).join('');
  return initials.includes(acronym.toLowerCase());
}

/** Acronyms whose first use on the page is not spelled out, in page order. */
export function unexpandedAcronyms(mdx: string, locale: Locale): string[] {
  const text = pageText(mdx, locale);
  const known = (a: string) =>
    COMMON.has(a) ||
    NAMES.has(a) ||
    COMMON.has(a.toUpperCase()) ||
    COMMON.has(a.replace(/e$/, '')) ||
    MIXED_WORDS.test(a) ||
    /^SIG[A-Z0-9]+$/.test(a);
  const uses = [...text.matchAll(ACRONYM_RE)].filter(
    (m) =>
      !known(m[1]!) &&
      !NAMES.has(m[0]) && // VMBus: the trailing s is not a plural
      !/^\/\d/.test(text.slice(m.index + m[0].length)) && // product names such as VM/370, OS/360
      !inLabel(text, m.index),
  );
  const seen = new Set<string>();
  const out: string[] = [];
  // a numbered family (EL0–EL3, PL0–PL3) is spelled out once for all its members
  const family = (x: string) => (/\d$/.test(x) ? x.replace(/\d+$/, '') : null);
  const families = new Set<string>();
  uses.forEach((m, i) => {
    const a = m[1]!;
    if (seen.has(a)) return;
    seen.add(a);
    const end = m.index + m[0].length;
    const fam = family(a);
    if (fam && families.has(fam)) return;
    // `exception levels EL0`: a numbered name right after the words it abbreviates
    const words = text
      .slice(Math.max(0, m.index - 40), m.index)
      .split(/[.。;；:：\n(（]/)
      .pop()!;
    if (
      fam &&
      (spells(words.trim().split(/\s+/).slice(-3).join(' '), fam) ||
        /\p{Script=Han}{2,}\s*$/u.test(words)) // 「例外層級 EL0」
    ) {
      families.add(fam);
      return;
    }
    if (expandedAt(text, m.index, end, a) || definedAfter(text, a, end)) {
      if (fam) families.add(fam);
      return;
    }
    if (compoundGlossed(text, a, end)) return;
    // a first use in a heading-like label, spelled out at its next use in the same paragraph
    const paraEnd = text.indexOf('\n\n', end);
    const next = uses.slice(i + 1).find((n) => n[1] === a);
    if (next && (paraEnd < 0 || next.index < paraEnd))
      if (expandedAt(text, next.index, next.index + next[0].length, a)) return;
    out.push(a);
  });
  return out;
}

/**
 * Acronyms spelled out twice on one page, or spelled out right after their full name was already
 * written (「強制存取控制……MAC（mandatory access control，強制存取控制）」, “Grand Central Dispatch;
 * GCD (Grand Central Dispatch)”). The Fix9 acronym batch added such second expansions (Fix10).
 */
export function repeatedExpansions(mdx: string, locale: Locale): string[] {
  const text = pageText(mdx, locale);
  const count = new Map<string, number>();
  const out = new Set<string>();
  for (const m of text.matchAll(ACRONYM_RE)) {
    const a = m[1]!;
    const end = m.index + m[0].length;
    if (!expandedAt(text, m.index, end, a)) continue;
    const after = /^\s?[（(]([^()（）]*)/.exec(text.slice(end));
    // a Chinese-only parenthesis may be a remark (「L1 TLB（數十個項目）」), not a second expansion
    const first = after?.[1]!.split(/[,;:，；：、]/)[0] ?? '';
    // only `ACR (full name)` counts: an acronym closing a Chinese remark is not an expansion here
    if (!after || first.includes(a) || !spells(first, a)) continue;
    count.set(a, (count.get(a) ?? 0) + 1);
    if (count.get(a)! > 1) out.add(a);
    if (!after) continue;
    const names = after[1]!.split(/[,;:，；：、]/).map((x) => x.trim().toLowerCase());
    // the full name written just before, in the same paragraph (“Grand Central Dispatch …; GCD (…)”)
    const before = text
      .slice(Math.max(0, m.index - 80), m.index)
      .split('\n\n')
      .pop()!
      .toLowerCase();
    if (names.some((n) => n.length >= 4 && before.includes(n))) out.add(a);
  }
  return [...out];
}
