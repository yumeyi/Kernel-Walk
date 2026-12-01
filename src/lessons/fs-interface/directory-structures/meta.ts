import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'directory-structures',
  chapter: 'fs-interface',
  order: 50,
  type: 'sim',
  level: 2,
  title: { en: 'Directory Structures', 'zh-TW': '目錄結構' },
  summary: {
    en: 'Run the same kinds of operations on single-level, two-level, tree, acyclic-graph and general-graph directories and see which ones each structure allows, how paths are resolved, and why cycles need garbage collection.',
    'zh-TW':
      '在單層、兩層、樹狀、無環圖與一般圖目錄上執行同樣的操作，看各結構允許什麼、路徑如何解析，以及為什麼有環時需要垃圾回收。',
  },
  tags: [
    'directory',
    'path',
    'absolute path',
    'relative path',
    'tree',
    'DAG',
    'garbage collection',
    '目錄',
    '路徑',
  ],
  prerequisites: ['file-concept'],
  references: [
    'POSIX.1-2017 — Pathname Resolution (XBD §4.13), unlink(3p), rmdir(3p)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
