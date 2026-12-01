import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'mounting',
  chapter: 'fs-interface',
  order: 70,
  type: 'sim',
  level: 1,
  title: { en: 'Mounting', 'zh-TW': '掛載' },
  summary: {
    en: 'Mount a USB stick and a CD onto directories of the root file system, see what they hide and how paths cross file-system boundaries, and find out why unmounting a busy file system fails.',
    'zh-TW':
      '把隨身碟與光碟掛載到根檔案系統的目錄上，看它們遮蔽了什麼、路徑如何跨過檔案系統邊界，以及為什麼忙碌的檔案系統無法卸載。',
  },
  tags: ['mount', 'umount', 'mount point', 'file system', 'EBUSY', 'namespace', '掛載', '卸載'],
  prerequisites: ['directory-structures'],
  references: [
    'Linux man-pages — mount(2), umount(2), mount_namespaces(7)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
