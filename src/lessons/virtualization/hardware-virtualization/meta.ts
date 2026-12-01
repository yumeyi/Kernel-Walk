import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'hardware-virtualization',
  chapter: 'virtualization',
  order: 30,
  type: 'step',
  level: 3,
  title: { en: 'Hardware-Assisted Virtualization', 'zh-TW': '硬體輔助虛擬化' },
  summary: {
    en: 'Follow VM entry and VM exit through the VMCS, see how nested paging (EPT) adds a second page table, and count the memory references of a two-dimensional page walk.',
    'zh-TW':
      '跟著 VM entry 與 VM exit 經過 VMCS，看 nested paging（EPT）如何加上第二層 page table，並數出二維 page-table walk 的記憶體參照次數。',
  },
  tags: [
    'VT-x',
    'AMD-V',
    'VMCS',
    'VM exit',
    'EPT',
    'nested paging',
    'two-dimensional page walk',
    '硬體輔助虛擬化',
    '巢狀分頁', // term-ok: zh search alias
  ],
  prerequisites: ['trap-and-emulate', 'hierarchical-paging', 'tlb'],
  references: [
    'Intel 64 and IA-32 Architectures Software Developer’s Manual, Vol. 3C (VMX, EPT); AMD64 Architecture Programmer’s Manual, Vol. 2 (SVM, nested paging); Bhargava et al. — Accelerating Two-Dimensional Page Walks for Virtualized Systems (ASPLOS 2008)',
  ],
};

export default meta;
