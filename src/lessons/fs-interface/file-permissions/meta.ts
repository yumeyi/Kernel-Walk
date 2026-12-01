import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'file-permissions',
  chapter: 'fs-interface',
  order: 90,
  type: 'calc',
  level: 1,
  title: { en: 'Permissions and ACLs', 'zh-TW': '權限與 ACL' },
  summary: {
    en: 'Toggle rwx, setuid, setgid and sticky bits, see the octal mode and the ls -l string, test what different users may do, and compare with a POSIX ACL.',
    'zh-TW':
      '切換 rwx、setuid、setgid 與 sticky 位元，查看八進位模式與 ls -l 字串，測試不同使用者能做什麼，並與 POSIX ACL 比較。',
  },
  tags: ['chmod', 'rwx', 'octal', 'umask', 'setuid', 'sticky bit', 'ACL', 'ls -l', '權限'],
  prerequisites: ['file-concept'],
  references: [
    'POSIX.1-2017 — <sys/stat.h>, chmod(3p), umask(3p); Linux man-pages — acl(5), path_resolution(7)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
