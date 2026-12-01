import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'links',
  chapter: 'fs-interface',
  order: 60,
  type: 'sim',
  level: 2,
  title: { en: 'Hard Links and Symbolic Links', 'zh-TW': '硬連結與符號連結' },
  summary: {
    en: 'Run ln, ln -s, cp, mv and rm on a small directory and watch link counts, shared data and dangling symbolic links change.',
    'zh-TW':
      '在小型目錄上執行 ln、ln -s、cp、mv 與 rm，觀察連結數、共用的資料，以及懸空的符號連結如何變化。',
  },
  tags: ['hard link', 'symbolic link', 'ln', 'unlink', 'dangling', 'inode', 'link count', '連結'],
  prerequisites: ['file-concept', 'directory-structures'],
  references: [
    'POSIX.1-2017 — link(3p), symlink(3p), unlink(3p), rename(3p); Linux man-pages — path_resolution(7), symlink(7)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
