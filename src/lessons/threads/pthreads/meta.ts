import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'pthreads',
  chapter: 'threads',
  order: 40,
  type: 'step',
  level: 2,
  title: { en: 'Pthreads: Create, Join, Detach', 'zh-TW': 'Pthreads：建立、等待與分離' },
  summary: {
    en: 'Walk through pthread_create, pthread_join and pthread_detach — including the classic bug of passing &i to every thread and its fix.',
    'zh-TW':
      '逐步走過 pthread_create、pthread_join 與 pthread_detach，包含把 &i 傳給每個執行緒的經典錯誤與修正。',
  },
  tags: ['pthread', 'pthread_create', 'pthread_join', 'pthread_detach', 'POSIX', '執行緒', '競爭'],
  prerequisites: ['threading-models'],
  references: [
    'POSIX.1-2017 — pthread_create(3p), pthread_join(3p), pthread_detach(3p), pthread_exit(3p)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
