import { stepPhrases } from './stepClaims.scan';

/**
 * Test helper for `stepClaims.test.ts`: `quoted('synchronization/liveness/quiz.ts', 'time 10')` returns
 * the sentences of that file that quote the phrase, and throws if none do (the claim is stale). Call
 * it inside an `it` that runs the engine and asserts what the sentence says; the guard counts the
 * phrase as checked only there.
 */
const raw = import.meta.glob<string>(
  ['./*/*/{content,conventions}.*.mdx', './*/*/quiz.ts', '!./_templates/**'],
  { query: '?raw', import: 'default', eager: true },
);

export function quoted(file: string, phrase: string): string[] {
  const src = raw[`./${file}`];
  if (src === undefined) throw new Error(`quoted(): no lesson file ${file}`);
  if (!stepPhrases(file, src).includes(phrase.toLowerCase()))
    throw new Error(`quoted(): ${file} no longer quotes “${phrase}”`);
  return src
    .split(/(?<=[.!?。！？])\s+|\n+/)
    .filter((s) => s.toLowerCase().includes(phrase.toLowerCase()));
}
