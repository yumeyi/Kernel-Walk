import { describe, expect, it } from 'vitest';
import { GLOSSARY } from '@/i18n/glossary';
import {
  repeatedExpansions,
  spells,
  unexpandedAcronyms,
  type Locale,
} from './acronymFirstUse.scan';
import type { QuizQuestion } from './types';

const raw = import.meta.glob<string>(['./*/*/{content,conventions}.*.mdx', '!./_templates/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

const localeOf = (path: string): Locale => (path.includes('.zh-TW.') ? 'zh-TW' : 'en');

const pages = Object.entries(raw).map(([path, src]) => ({
  file: path.slice(2),
  found: unexpandedAcronyms(src, localeOf(path)),
  repeated: repeatedExpansions(src, localeOf(path)),
}));

const quizzes = import.meta.glob<QuizQuestion[]>(['./*/*/quiz.ts', '!./_templates/**'], {
  import: 'default',
  eager: true,
});

/** A quiz in reading order: each prompt, then its explanation (options are never annotated). */
const quizText = (questions: readonly QuizQuestion[], locale: Locale) =>
  questions.map((q) => `${q.prompt[locale]}\n\n${q.explanation[locale]}`).join('\n\n');

describe('an acronym is spelled out at its first use on each page', () => {
  it('every acronym gives its full name where the page first uses it', () => {
    expect(pages.flatMap((p) => p.found.map((a) => `${p.file}: ${a}`))).toEqual([]);
  });

  it('no page spells an acronym out twice, or right after writing its full name (Fix10)', () => {
    expect(pages.flatMap((p) => p.repeated.map((a) => `${p.file}: ${a}`))).toEqual([]);
    const quizRepeats = Object.entries(quizzes).flatMap(([path, questions]) =>
      (['en', 'zh-TW'] as const).flatMap((locale) =>
        repeatedExpansions(quizText(questions, locale), locale).map(
          (a) => `${path.slice(2)} ${locale}: ${a}`,
        ),
      ),
    );
    expect(quizRepeats).toEqual([]);
  });

  it('every glossary definition spells out the other acronyms it uses (Fix10 X1)', () => {
    // the entry's own name comes first, as on the Glossary page and in the tooltip
    const found = Object.entries(GLOSSARY).flatMap(([id, e]) =>
      (['en', 'zh-TW'] as const).flatMap((locale) =>
        e.definition
          ? unexpandedAcronyms(`${e.en}: ${e.definition[locale]}`, locale)
              // the entry's own abbreviation (“often written PTE”, 「簡稱 RR」) is spelled by its name
              .filter((a) => !spells(e.en, a))
              .map((a) => `glossary ${id} ${locale}: ${a}`)
          : [],
      ),
    );
    expect(found).toEqual([]);
  });

  it('every acronym gives its full name where each quiz first uses it, per locale', () => {
    const found = Object.entries(quizzes).flatMap(([path, questions]) =>
      (['en', 'zh-TW'] as const).flatMap((locale) =>
        unexpandedAcronyms(quizText(questions, locale), locale).map(
          (a) => `${path.slice(2)} ${locale}: ${a}`,
        ),
      ),
    );
    expect(found).toEqual([]);
  });

  it('reads a quiz in order, prompt before explanation, and skips the options', () => {
    const q: QuizQuestion = {
      kind: 'choice',
      prompt: { en: 'What does the TLB cache?', 'zh-TW': 'TLB 快取什麼？' },
      options: [{ en: 'An MMU', 'zh-TW': 'MMU' }],
      answer: 0,
      explanation: {
        en: 'The TLB (translation look-aside buffer) caches translations.',
        'zh-TW': 'TLB（translation look-aside buffer，轉譯後備緩衝區）快取轉換。',
      },
    };
    expect(unexpandedAcronyms(quizText([q], 'en'), 'en')).toEqual(['TLB']);
    expect(unexpandedAcronyms(quizText([q], 'zh-TW'), 'zh-TW')).toEqual(['TLB']);
    expect(unexpandedAcronyms(quizText([{ ...q, prompt: q.explanation }], 'en'), 'en')).toEqual([]);
  });

  it('catches the Fix7 address-spaces miss and accepts the usual ways to expand', () => {
    // Fix7 0f6bffc4: TLB first appeared without its full name
    expect(unexpandedAcronyms('The TLB caches translations.', 'en')).toEqual(['TLB']);
    expect(unexpandedAcronyms('A translation look-aside buffer (TLB) caches them.', 'en')).toEqual(
      [],
    );
    expect(
      unexpandedAcronyms('The TLB (translation look-aside buffer) caches them.', 'en'),
    ).toEqual([]);
    expect(
      unexpandedAcronyms('讀寫鎖與 <Term id="rcu" first />。之後 RCU 很快。', 'zh-TW'),
    ).toEqual([]);
    expect(
      unexpandedAcronyms(
        'Only the first use counts: NUMA (non-uniform memory access), NUMA.',
        'en',
      ),
    ).toEqual([]);
    // a label followed by (ACR: …), or spelled out at its next use in the same paragraph
    expect(
      unexpandedAcronyms('- **GPU cores** (GPU: graphics processing unit): more', 'en'),
    ).toEqual([]);
    expect(
      unexpandedAcronyms('**SSD transfers.** The cost on an SSD (solid-state drive).', 'en'),
    ).toEqual([]);
    expect(
      unexpandedAcronyms('**SSD transfers.**\n\nThe cost on an SSD (solid-state drive).', 'en'),
    ).toEqual(['SSD']);
    // a compound glossed as a whole counts when the gloss spells the acronym
    expect(
      unexpandedAcronyms('RAII lock guards (resource acquisition is initialization)', 'en'),
    ).toEqual([]);
    expect(
      unexpandedAcronyms('OOM killer（out-of-memory killer，記憶體不足殺手）', 'zh-TW'),
    ).toEqual([]);
    expect(unexpandedAcronyms('**NAND 快閃記憶體**（flash memory）', 'zh-TW')).toEqual(['NAND']);
    // emphasis is not text; hyphenated names and quoted UI labels are not first uses
    expect(unexpandedAcronyms('**SSTF** (shortest seek time first) and SSTF', 'en')).toEqual([]);
    expect(unexpandedAcronyms('RISC-V and VT-x', 'en')).toEqual([]);
    expect(unexpandedAcronyms('開啟「KSM 合併」。KSM 會掃描', 'zh-TW')).toEqual(['KSM']);
    // an option list in parentheses is not a full name; code, headings and common words are skipped
    expect(unexpandedAcronyms('Tell the SSD (`TRIM`) about it.', 'en')).toEqual(['SSD']);
    expect(unexpandedAcronyms('## TLB\n\nThe CPU runs `MAP_SHARED` on POSIX.', 'en')).toEqual([]);
    // instruction, method, signal and errno names and capitals for emphasis are not acronyms
    expect(
      unexpandedAcronyms('IN and OUT; REST (representational state transfer) has PUT', 'en'),
    ).toEqual([]);
    expect(unexpandedAcronyms('on SIGTERM or EAGAIN, raise #GP; do NOT', 'en')).toEqual([]);
  });

  it('Fix10: a parenthesis must spell the acronym; mixed case, slashes and word prefixes count', () => {
    // (a) the parenthesis holds examples or a version, not the name
    expect(unexpandedAcronyms('they must use IPC (pipes, shared memory)', 'en')).toEqual(['IPC']);
    expect(unexpandedAcronyms('Linux CFS (2.6.23–6.5) and EEVDF (since 6.6)', 'en')).toEqual([
      'CFS',
      'EEVDF',
    ]);
    expect(unexpandedAcronyms('IPC（pipe、共享記憶體）', 'zh-TW')).toEqual(['IPC']);
    expect(unexpandedAcronyms('IPC (interprocess communication)', 'en')).toEqual([]);
    expect(
      unexpandedAcronyms(
        'NVMe (Non-Volatile Memory Express) on PCIe (Peripheral Component Interconnect Express)',
        'en',
      ),
    ).toEqual([]);
    // (b), (e) an acronym inside some other parenthesis is not spelled out
    expect(
      unexpandedAcronyms('(see <LessonLink id="linux-cfs">Linux CFS</LessonLink>) CFS', 'en'),
    ).toEqual(['CFS']);
    expect(unexpandedAcronyms('memory (a DMA buffer, a large page)', 'en')).toEqual(['DMA']);
    expect(
      unexpandedAcronyms('A translation look-aside buffer (TLB) and 直接記憶體存取（DMA）', 'en'),
    ).toEqual([]);
    expect(unexpandedAcronyms('Completely Fair Scheduler — CFS (Linux 2.6.23–6.5)', 'en')).toEqual(
      [],
    );
    expect(
      unexpandedAcronyms('陣列（RAID，redundant array of independent disks）', 'zh-TW'),
    ).toEqual([]);
    // (c) word-prefixed, (d) mixed case, (f) next to a slash
    expect(unexpandedAcronyms('the cold-TLB penalty', 'en')).toEqual(['TLB']);
    expect(unexpandedAcronyms('an NVMe SSD (solid-state drive) on PCIe', 'en')).toEqual([
      'NVMe',
      'PCIe',
    ]);
    expect(unexpandedAcronyms('RSS/MSI-X steering', 'en')).toEqual(['RSS', 'MSI-X']);
    expect(unexpandedAcronyms('two CPUs, many OSes and GHz clocks', 'en')).toEqual([]);
    expect(spells('pipes, shared memory', 'IPC')).toBe(false);
    expect(spells('symmetric multiprocessing', 'SMP')).toBe(true);
  });

  it('Fix10: names, mnemonics and numbered families found while fixing are not misread', () => {
    // function words give no letters; a whole parenthesis may spell it
    expect(unexpandedAcronyms('(only a fraction of a percent for FIFO)', 'en')).toEqual(['FIFO']);
    expect(unexpandedAcronyms('FIFO (first in, first out) order', 'en')).toEqual([]);
    expect(unexpandedAcronyms('XOR (exclusive or) parity', 'en')).toEqual([]);
    // “short for”, #-mnemonics, product names with a slash, VMBus
    expect(unexpandedAcronyms('RELRO being short for relocation read-only', 'en')).toEqual([]);
    expect(unexpandedAcronyms('a limit violation raises #SS or #PF', 'en')).toEqual([]);
    expect(unexpandedAcronyms('IBM’s VM/370 and Hyper-V’s VMBus', 'en')).toEqual([]);
    // a numbered family is spelled out once
    expect(
      unexpandedAcronyms('ARM has exception levels EL0–EL3: EL1 for the kernel', 'en'),
    ).toEqual([]);
    expect(unexpandedAcronyms('ARM 有例外層級 EL0–EL3', 'zh-TW')).toEqual([]);
    expect(unexpandedAcronyms('the kernel runs in EL1', 'en')).toEqual(['EL1']);
  });

  it('Fix10: flags a second expansion, or one right after the full name', () => {
    expect(
      repeatedExpansions(
        'NUMA (non-uniform memory access). Later NUMA (non-uniform memory access).',
        'en',
      ),
    ).toEqual(['NUMA']);
    expect(
      repeatedExpansions(
        'Grand Central Dispatch work this way; GCD (Grand Central Dispatch) also',
        'en',
      ),
    ).toEqual(['GCD']);
    expect(repeatedExpansions('GCD (Grand Central Dispatch) lets you queue work.', 'en')).toEqual(
      [],
    );
    // a Chinese remark after an acronym is not a second expansion
    expect(
      repeatedExpansions(
        'TLB（translation look-aside buffer，轉譯後備緩衝區）。L1 TLB（數十個項目）',
        'zh-TW',
      ),
    ).toEqual([]);
  });
});
