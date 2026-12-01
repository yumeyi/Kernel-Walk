import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'vm-concepts',
  chapter: 'virtualization',
  order: 10,
  type: 'explorer',
  level: 1,
  title: { en: 'Virtual Machines and Hypervisor Types', 'zh-TW': '虛擬機器與 hypervisor 的類型' },
  summary: {
    en: 'See what a virtual machine is, how type 0, type 1 and type 2 hypervisors sit in the stack, and why isolation, consolidation, snapshots and migration make virtualization so useful.',
    'zh-TW':
      '認識虛擬機器是什麼、type 0、type 1 與 type 2 hypervisor 在軟硬體層級中的位置，以及隔離、整併、快照與遷移為何讓虛擬化如此有用。',
  },
  tags: [
    'virtual machine',
    'hypervisor',
    'VMM',
    'type 1',
    'type 2',
    'ESXi',
    'KVM',
    'Xen',
    '虛擬機器',
    '虛擬化',
  ],
  prerequisites: ['kernel-architectures'],
  references: [
    'Popek & Goldberg — Formal Requirements for Virtualizable Third Generation Architectures (CACM, 1974); Smith & Nair — Virtual Machines (2005)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
