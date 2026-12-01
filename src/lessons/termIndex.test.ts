import { describe, expect, it } from 'vitest';
import { GLOSSARY } from '@/i18n/glossary';
import { LESSONS } from './registry';
import { TERM_INDEX, termIdsInMdx } from './termIndex';

// Test-only: the raw sources the build-time index is derived from.
const raw = import.meta.glob<string>(['./*/*/{content,conventions}.*.mdx', '!./_templates/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

describe('termIndex', () => {
  it('extracts ids regardless of attribute order', () => {
    const ids = termIdsInMdx('a <Term id="x" first /> b <Term first cap id="y"/> <Term idx="z" />');
    expect([...ids].sort()).toEqual(['x', 'y']);
  });

  it('only references known glossary ids and links each used term to lessons', () => {
    expect(TERM_INDEX.size).toBeGreaterThan(20);
    for (const id of TERM_INDEX.keys()) expect(GLOSSARY[id], id).toBeDefined();
  });

  it('matches the raw MDX of both locales, in course order', () => {
    const expected = new Map<string, string[]>();
    for (const l of LESSONS) {
      const ids = new Set<string>();
      for (const locale of ['en', 'zh-TW']) {
        for (const name of ['content', 'conventions']) {
          const src = raw[`${l.dir}/${name}.${locale}.mdx`];
          if (src) for (const id of termIdsInMdx(src)) ids.add(id);
        }
      }
      for (const id of ids) expected.set(id, [...(expected.get(id) ?? []), l.meta.id]);
    }
    expect(new Map(TERM_INDEX)).toEqual(expected);
  });

  it('Fix11 Gap B: the new cross-chapter terms link to the lesson that teaches them', () => {
    const teaches: Record<string, string> = {
      idt: 'interrupts',
      irq: 'interrupts',
      softirq: 'interrupts',
      apic: 'timer-protection',
      smp: 'multiprocessor-architecture',
      mesi: 'multiprocessor-architecture',
      asid: 'tlb',
      'beladys-anomaly': 'beladys-anomaly',
      'tlb-reach': 'vm-considerations',
      elf: 'linking-loading',
      plt: 'linking-loading',
      got: 'linking-loading',
      'compare-and-swap': 'atomic-instructions',
      'test-and-set': 'atomic-instructions',
      'spurious-wakeup': 'monitors',
      dentry: 'vfs',
      trim: 'nvm-ssd',
      fsck: 'journaling',
      snapshot: 'cow-log-structured-fs',
      'access-matrix': 'access-matrix',
      setuid: 'protection-domains',
      seccomp: 'sandboxing',
      'vm-exit': 'hardware-virtualization',
    };
    for (const [id, lesson] of Object.entries(teaches))
      expect(TERM_INDEX.get(id) ?? [], id).toContain(lesson);
  });
});
