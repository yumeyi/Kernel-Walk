import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'paravirtualization',
  chapter: 'virtualization',
  order: 40,
  type: 'explorer',
  level: 2,
  title: { en: 'Paravirtualization', 'zh-TW': '半虛擬化（paravirtualization）' },
  summary: {
    en: 'Compare full, para- and hardware-assisted virtualization, then explore how a guest that knows it is virtualized talks to the hypervisor with hypercalls, event channels, grant tables and virtio.',
    'zh-TW':
      '比較完全虛擬化、半虛擬化與硬體輔助虛擬化，再看知道自己被虛擬化的客體如何以 hypercall、event channel、grant table 與 virtio 和 hypervisor 溝通。',
  },
  tags: [
    'paravirtualization',
    'Xen',
    'hypercall',
    'virtio',
    'grant table',
    'event channel',
    'split driver',
    '半虛擬化',
  ],
  prerequisites: ['trap-and-emulate', 'hardware-virtualization'],
  references: [
    'Barham et al. — Xen and the Art of Virtualization (SOSP 2003); OASIS — Virtual I/O Device (VIRTIO) Specification; Xen Project documentation (PV, PVH and HVM guests)',
  ],
};

export default meta;
