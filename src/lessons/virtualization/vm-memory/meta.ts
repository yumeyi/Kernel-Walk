import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'vm-memory',
  chapter: 'virtualization',
  order: 50,
  type: 'sim',
  level: 3,
  title: { en: 'VM Memory Management', 'zh-TW': '虛擬機器的記憶體管理' },
  summary: {
    en: 'Start more VMs than the host has memory for, then see how overcommit, ballooning and page sharing (KSM) decide whether the host swaps — and who pays when it does.',
    'zh-TW':
      '啟動比主機記憶體所能容納更多的 VM，再看超額配置、ballooning 與 page sharing（KSM）如何決定主機會不會交換——以及交換發生時誰要付出代價。',
  },
  tags: [
    'memory overcommit',
    'ballooning',
    'KSM',
    'page sharing',
    'host swapping',
    'virtual machine memory',
    '記憶體超額配置',
    '分頁共用', // term-ok: zh search alias
  ],
  prerequisites: ['hardware-virtualization', 'copy-on-write', 'swap-space'],
  references: [
    'Waldspurger — Memory Resource Management in VMware ESX Server (OSDI 2002); Linux kernel documentation — Kernel Samepage Merging; virtio-balloon specification',
  ],
};

export default meta;
