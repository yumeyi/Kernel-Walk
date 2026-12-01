import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'kernel-modules',
  chapter: 'os-structure',
  order: 20,
  type: 'step',
  level: 2,
  title: { en: 'Loadable Kernel Modules', 'zh-TW': '可載入核心模組' },
  summary: {
    en: 'Follow a module through insmod: loading, symbol resolution, registration, being called through a function-pointer table, and rmmod — including what happens when a symbol is missing or the module is still in use.',
    'zh-TW':
      '跟著一個模組走過 insmod：載入、符號解析、註冊、透過函式指標表被呼叫，以及 rmmod，包括符號缺失或模組仍在使用中時會發生什麼事。',
  },
  tags: [
    'kernel module',
    'insmod',
    'rmmod',
    'modprobe',
    'symbol table',
    'module_init',
    'file_operations',
    'refcount',
    '核心模組',
  ],
  prerequisites: ['kernel-architectures'],
  references: [
    'Linux kernel documentation — Building External Modules (Documentation/kbuild/modules.rst); Salzman, Burian, Pomerantz et al. — The Linux Kernel Module Programming Guide; Corbet, Rubini, Kroah-Hartman — Linux Device Drivers, 3rd ed., ch. 2',
    'Linux kernel documentation — BPF Documentation (Documentation/bpf/); Extensible Scheduler Class (Documentation/scheduler/sched-ext.rst)',
  ],
};

export default meta;
