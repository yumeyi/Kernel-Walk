import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'thread-concept',
  chapter: 'threads',
  order: 10,
  type: 'explorer',
  level: 1,
  title: { en: 'What Threads Share', 'zh-TW': '執行緒共用什麼' },
  summary: {
    en: 'Click through a process’s address space to see which parts all threads share and which each thread owns — and how that differs between two processes.',
    'zh-TW':
      '點選行程的位址空間，看哪些部分由所有執行緒共用、哪些是每個執行緒自己的，以及兩個行程之間又有什麼不同。',
  },
  tags: ['threads', 'process', 'stack', 'heap', 'TLS', 'pthread', '執行緒', '行程'],
  prerequisites: ['process-memory-layout'],
  references: [
    'POSIX.1-2017 — pthread_create(3p), pthread_key_create(3p); ISO C11 _Thread_local',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
