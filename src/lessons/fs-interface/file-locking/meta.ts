import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'file-locking',
  chapter: 'fs-interface',
  order: 30,
  type: 'sim',
  level: 2,
  title: { en: 'File Locking', 'zh-TW': '檔案鎖定' },
  summary: {
    en: 'Three processes request shared and exclusive locks on one file. Switch between advisory and mandatory locking to see who is actually stopped from reading or writing.',
    'zh-TW':
      '三個行程對同一個檔案要求共享鎖與獨占鎖。切換建議式與強制式鎖定，看誰真的會被擋下、無法讀寫。',
  },
  tags: [
    'flock',
    'fcntl',
    'lock',
    'advisory',
    'mandatory',
    'shared lock',
    'exclusive lock',
    '檔案鎖',
  ],
  prerequisites: ['open-file-tables'],
  references: [
    'POSIX.1-2017 — fcntl(3p); Linux man-pages — flock(2), fcntl_locking(2) (“Mandatory locking”, removed in Linux 5.15)',
  ],
};

export default meta;
