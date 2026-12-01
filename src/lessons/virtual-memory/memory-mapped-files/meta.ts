import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'memory-mapped-files',
  chapter: 'virtual-memory',
  order: 90,
  type: 'sim',
  level: 2,
  title: { en: 'Memory-Mapped Files', 'zh-TW': '記憶體映射檔案' },
  summary: {
    en: 'Map a file into the address space and use it like memory: faults load pages from the page cache, shared mappings let two processes see each other’s writes, private mappings copy on write, and msync pushes dirty pages to disk. Compare with read() and write().',
    'zh-TW':
      '把檔案映射進位址空間，像記憶體一樣存取：page fault 從 page cache 載入 page，共享映射讓兩個行程互相看到寫入，私有映射則寫入時複製，msync 把 dirty page 寫回磁碟。並與 read()、write() 比較。',
  },
  tags: [
    'mmap',
    'memory-mapped file',
    'page cache',
    'MAP_SHARED',
    'MAP_PRIVATE',
    'msync',
    '記憶體映射檔案',
    '分頁快取', // term-ok: zh search alias
    '共享映射',
  ],
  prerequisites: ['demand-paging', 'copy-on-write'],
  references: [
    'POSIX.1-2017 — mmap(), munmap(), msync()',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 23 (Complete Virtual Memory Systems)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
