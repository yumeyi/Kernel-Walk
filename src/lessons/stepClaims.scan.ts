/**
 * Scanner for sentences that quote a step, tick or time of a simulation (“both flags are up after
 * step 2”, 「L 在時間 10 釋放鎖」). Such a number is a claim about what the engine does; Fix8 wrote
 * “after four steps both flags are up” for Peterson without running it, and Fix8's liveness quiz
 * said L left the critical section at 9 instead of 10. `stepClaims.test.ts` requires each quoted
 * number to be checked by a test that runs the engine.
 */

const NUM_EN = String.raw`(?:\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)`;
const EN = new RegExp(
  String.raw`\b(?:steps? \d+(?:[–-]\d+)?|ticks? \d+(?:[–-]\d+)?|time \d+|t ?= ?\d+|${NUM_EN} steps)\b`,
  'gi',
);
const ZH =
  /第 ?\d+(?:[–-]\d+)? ?(?:步|個 tick)|第 ?[一二三四五六七八九十]+ ?步|時間 ?\d+|(?:走|走完|跑|前|後)[兩二三四五六七八九十\d]+ ?步|tick \d+/g;

/** Text a reader sees: code blocks and inline code removed; headings kept only as section marks. */
const prose = (src: string) =>
  src
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`]*`/g, '')
    .replace(/^(#{1,6}) .*$/gm, '$1');

/**
 * A duration or a parameter range, not a moment of the run: “device time 10 µs”, “copy time 1–6
 * ms”, 「執行時間 6 以上」.
 */
const DURATION_EN =
  /\b(?:device|copy|process|print|burst|waiting|response|turnaround|access|seek|transfer) time \d+$/i;
const DURATION_ZH = /(?:執行|裝置|複製|處理|列印|等待|回應|周轉|存取|傳輸)時間 ?\d+$/;
const isDuration = (text: string, start: number, end: number) => {
  const before = text.slice(Math.max(0, start - 20), end);
  return (
    DURATION_EN.test(before) ||
    DURATION_ZH.test(before) ||
    (/^(?:time|時間)/i.test(text.slice(start, end)) &&
      /^\s?(?:[–-]\d|µs|us|ns|ms|s\b)/.test(text.slice(end)))
  );
};

/** The number of a step phrase, if it names one step (“step 4”, 「第 4 步」, 「第三步」). */
const ZH_DIGIT = '一二三四五六七八九';
function stepNumber(phrase: string): number | null {
  const m = /^(?:steps? |第 ?)(\d+|[一二三四五六七八九])(?: ?步)?/i.exec(phrase);
  if (!m || !/步|step/i.test(phrase)) return null;
  return /\d/.test(m[1]!) ? Number(m[1]) : ZH_DIGIT.indexOf(m[1]!) + 1;
}

/**
 * “go to step 4”, 「回到第 2 步」: a reference to item N of a numbered list in the same section
 * (`4. …` at the start of a line, or an inline “(4)”, before or after it), or to one “above”.
 * Algorithm pages number their steps; that is not a step of the simulation.
 */
function listReference(text: string, start: number, end: number): boolean {
  const n = stepNumber(text.slice(start, end));
  if (n === null) return false;
  if (/^ ?(?:above|上面|上述)/.test(text.slice(end))) return true;
  const before = text
    .slice(0, start)
    .split(/\n#{1,6}\n/)
    .at(-1)!;
  const after = text.slice(end).split(/\n#{1,6}\n/)[0]!;
  const section = `${before}\n${after}`;
  return new RegExp(String.raw`(?:^|\n)\s*${n}\. |\(${n}\) `).test(section);
}

/** The step/tick/time phrases a lesson file quotes, each once, normalised to lower case. */
export function stepPhrases(file: string, src: string): string[] {
  const text = prose(src);
  const res = file.endsWith('.zh-TW.mdx') ? [ZH] : file.endsWith('.en.mdx') ? [EN] : [EN, ZH];
  const out = new Set<string>();
  for (const re of res)
    for (const m of text.matchAll(re)) {
      const end = m.index + m[0].length;
      if (isDuration(text, m.index, end) || listReference(text, m.index, end)) continue;
      out.add(m[0].toLowerCase());
    }
  return [...out];
}
