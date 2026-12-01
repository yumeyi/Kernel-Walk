import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'linux-clone',
  chapter: 'threads',
  order: 70,
  type: 'explorer',
  level: 3,
  title: { en: 'Linux Tasks & clone()', 'zh-TW': 'Linux 任務與 clone()' },
  summary: {
    en: 'Toggle CLONE_VM, CLONE_FS, CLONE_FILES, CLONE_SIGHAND and CLONE_THREAD to see how one kernel system call produces a process, a thread, or a hybrid task.',
    'zh-TW':
      '切換 CLONE_VM、CLONE_FS、CLONE_FILES、CLONE_SIGHAND 與 CLONE_THREAD，看同一個核心系統呼叫如何建立出行程、執行緒或混合任務。',
  },
  tags: [
    'linux',
    'clone',
    'task_struct',
    'fork',
    'threads',
    'NPTL',
    'namespaces',
    '執行緒',
    '行程',
  ],
  prerequisites: ['thread-concept', 'process-lifecycle', 'threading-models'],
  references: [
    'Linux manual pages — clone(2), fork(2), pthreads(7); Linux kernel/fork.c (copy_process)',
  ],
};

export default meta;
