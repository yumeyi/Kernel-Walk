import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'memory-barriers',
  chapter: 'synchronization',
  order: 40,
  type: 'sim',
  level: 3,
  title: { en: 'Memory Models and Memory Barriers', 'zh-TW': '記憶體模型與記憶體屏障' },
  summary: {
    en: 'Give each CPU a store buffer, see a load pass an earlier store, watch Peterson’s algorithm fail on a real-world memory model, and repair it with a fence.',
    'zh-TW':
      '替每顆 CPU 加上 store buffer，看 load 越過先前的 store，觀察 Peterson 演算法在真實的記憶體模型下失效，並用 fence 修復。',
  },
  tags: [
    'memory model',
    'memory barrier',
    'store buffer',
    'TSO',
    'sequential consistency',
    'mfence',
    'litmus test',
    '記憶體模型',
  ],
  prerequisites: ['software-mutual-exclusion'],
  references: [
    'Sewell et al. — x86-TSO: A Rigorous and Usable Programmer’s Model for x86 Multiprocessors (CACM 2010)',
    'Intel 64 and IA-32 Architectures Software Developer’s Manual, Vol. 3A, revision 080 (June 2023), §9.2 (Memory Ordering; §8.2 in earlier revisions)',
  ],
};

export default meta;
