import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'containers',
  chapter: 'virtualization',
  order: 80,
  type: 'explorer',
  level: 2,
  title: { en: 'Containers', 'zh-TW': '容器' },
  summary: {
    en: 'Explore the namespaces, control groups and image layers that make a container, what docker run really does, and how containers compare with virtual machines in the software stack.',
    'zh-TW':
      '探索構成容器的 namespace、cgroup 與映像檔層，認識 docker run 實際做了什麼，並比較容器與虛擬機器在軟體層級中的差異。',
  },
  tags: [
    'container',
    'namespace',
    'cgroup',
    'overlayfs',
    'image layers',
    'Docker',
    'OS-level virtualization',
    'jail',
    'zones',
    '容器',
    '作業系統層級虛擬化',
  ],
  prerequisites: ['vm-concepts', 'sandboxing'],
  references: [
    'Linux man-pages — namespaces(7), cgroups(7), pivot_root(2); Linux kernel documentation — Overlay Filesystem; Open Container Initiative — Runtime and Image Specifications',
  ],
};

export default meta;
