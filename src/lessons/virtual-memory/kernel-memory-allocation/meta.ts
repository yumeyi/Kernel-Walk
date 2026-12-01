import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'kernel-memory-allocation',
  chapter: 'virtual-memory',
  order: 100,
  type: 'sim',
  level: 3,
  title: { en: 'Kernel Memory: Buddy and Slab', 'zh-TW': '核心記憶體配置：夥伴系統與 slab' },
  summary: {
    en: 'The kernel cannot page its own small, contiguous allocations like user memory. Watch the buddy system split and coalesce power-of-two blocks, and slab caches hand out fixed-size objects from full, partial and empty slabs.',
    'zh-TW':
      '核心不能像使用者記憶體那樣以 paging 處理自己的小塊連續配置。觀察夥伴系統如何分割與合併 2 的冪次大小的區塊，以及 slab 快取如何從滿、部分、空的 slab 發放固定大小的物件。',
  },
  tags: [
    'buddy system',
    'slab allocator',
    'kernel memory',
    'fragmentation',
    'kmalloc',
    '核心記憶體',
    '內部碎片',
    '外部碎片',
  ],
  prerequisites: ['contiguous-allocation', 'demand-paging'],
  references: [
    'Bonwick — The Slab Allocator: An Object-Caching Kernel Memory Allocator (USENIX 1994)',
    'Linux kernel source — mm/page_alloc.c (buddy allocator); Linux kernel documentation — mm/slub.rst',
  ],
};

export default meta;
