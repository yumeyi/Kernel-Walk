import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'monitors',
  chapter: 'synchronization',
  order: 80,
  type: 'sim',
  level: 2,
  title: { en: 'Monitors and Condition Variables', 'zh-TW': 'Monitor 與條件變數' },
  summary: {
    en: 'Watch producers and consumers share a monitor, see why a woken thread must re-check its condition under Mesa semantics, and compare with Hoare signaling.',
    'zh-TW':
      '觀察生產者與消費者共用 monitor，看為什麼在 Mesa 語意下被喚醒的執行緒必須重新檢查條件，並與 Hoare 的 signal 語意比較。',
  },
  tags: [
    'monitor',
    'condition variable',
    'mesa',
    'hoare',
    'wait',
    'signal',
    'pthread_cond_wait',
    '監視器', // term-ok: zh search alias
    '條件變數',
  ],
  prerequisites: ['semaphores'],
  references: [
    'Lampson, Redell — Experience with Processes and Monitors in Mesa, CACM 23(2), 1980',
    'POSIX.1-2017 — pthread_cond_wait(3p), pthread_cond_signal(3p)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 30 (Condition Variables)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
