import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'process-lifecycle',
  chapter: 'processes',
  order: 50,
  type: 'sim',
  level: 2,
  title: { en: 'Process Creation and Termination', 'zh-TW': '行程建立與終止' },
  summary: {
    en: 'Run fork() loops that double the number of processes, replace an image with exec(), and watch wait(), exit(), zombies and orphans adopted by init in a live process tree.',
    'zh-TW':
      '執行讓行程數量加倍的 fork() 迴圈、用 exec() 替換映像，並在即時的行程樹中觀察 wait()、exit()、殭屍行程與被 init 收養的孤兒行程。',
  },
  tags: [
    'fork',
    'exec',
    'wait',
    'exit',
    'zombie',
    'orphan',
    'init',
    'process tree',
    'copy-on-write',
    '行程建立',
    '殭屍行程',
  ],
  prerequisites: ['process-states', 'process-memory-layout'],
  references: [
    'POSIX.1-2017 — fork(3p), exec(3p), wait(3p), _exit(3p); Linux man-pages — fork(2), wait(2), execve(2), _exit(2)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
