import { describe, expect, it } from 'vitest';

/**
 * Fix6: bulk replacements (管道 → pipe, 陷阱 → trap, 環 → ring, 閘 → gate, 堆疊 → stack) also hit
 * words that only looked like those terms ("channels" → pipe, "pitfall" → Trap, "circular buffer" →
 * ring 狀). A term kept in English in zh-TW must then appear in the English text it translates.
 */
const modules = import.meta.glob<Record<string, unknown>>(
  [
    '/src/lessons/*/*/{strings,model,quiz,presets,meta}.ts',
    '/src/system/**/*.strings.ts',
    '/src/system/strings.ts',
  ],
  { eager: true },
);

const TERMS: Record<string, RegExp> = {
  pipe: /(?<![A-Za-z_])pipe(?![A-Za-z_(])/,
  trap: /(?<![A-Za-z_])[Tt]rap(?![A-Za-z_])/,
  ring: /(?<![A-Za-z_])ring(?![A-Za-z_])/,
  gate: /(?<![A-Za-z_])gate(?![A-Za-z_])/,
  stack: /(?<![A-Za-z_])stack(?![A-Za-z_])/,
};

type Pair = { where: string; en: string; zh: string };

function pairs(where: string, v: unknown, seen = new Set<unknown>()): Pair[] {
  if (!v || typeof v !== 'object' || seen.has(v)) return [];
  seen.add(v);
  const o = v as Record<string, unknown>;
  const out: Pair[] = [];
  if (typeof o.en === 'string' && typeof o['zh-TW'] === 'string')
    out.push({ where, en: o.en, zh: o['zh-TW'] });
  // defineStrings({ en: { key: … }, 'zh-TW': { key: … } })
  if (o.en && typeof o.en === 'object' && o['zh-TW'] && typeof o['zh-TW'] === 'object') {
    const en = o.en as Record<string, unknown>;
    const zh = o['zh-TW'] as Record<string, unknown>;
    for (const k of Object.keys(zh))
      if (typeof zh[k] === 'string' && typeof en[k] === 'string')
        out.push({ where: `${where} ${k}`, en: en[k], zh: zh[k] });
  }
  for (const [k, x] of Object.entries(o)) out.push(...pairs(`${where}.${k}`, x, seen));
  return out;
}

/** Real uses where the zh-TW text names the term although the English does not (with the reason). */
const ALLOWED: { where: string; term: string; reason: string }[] = [
  {
    where: 'lessons/virtualization/hardware-virtualization/strings.ts.strings step.exitCpuid',
    term: 'trap',
    reason: 'zh contrasts the VM exit with trap-and-emulate explicitly',
  },
  {
    where: 'lessons/protection/protection-domains/strings.ts.strings gate.',
    term: 'gate',
    reason: 'en templates say “the {gate} gate”; the zh labels carry the word gate themselves',
  },
  {
    where: 'lessons/security/buffer-overflow/',
    term: 'stack',
    reason: 'en “frame” is the stack frame',
  },
  {
    where: 'lessons/threads/pthreads/strings.ts.strings fix.end',
    term: 'stack',
    reason: 'en “frame” is the stack frame',
  },
  {
    where: 'lessons/synchronization/lock-free/strings.ts.strings ',
    term: 'stack',
    reason: 'the lock-free stack is the corrupted object; en leaves it implicit',
  },
];

const all = Object.entries(modules).flatMap(([path, mod]) => pairs(path.slice(5), mod));

describe('zh-TW terms kept in English match the English text', () => {
  it('collects text pairs from lessons and System in Motion', () => {
    expect(all.length).toBeGreaterThan(5000);
  });

  it.each(Object.keys(TERMS))('zh-TW “%s” only where the English says it too', (term) => {
    const bad = all
      .filter((p) => TERMS[term]!.test(p.zh) && !new RegExp(term, 'i').test(p.en))
      .filter((p) => !ALLOWED.some((a) => a.term === term && p.where.startsWith(a.where)))
      .map((p) => `${p.where}: ${p.zh.slice(0, 60)}`);
    expect(bad).toEqual([]);
  });
});
