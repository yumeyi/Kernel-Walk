import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'pipes',
  chapter: 'ipc',
  order: 30,
  type: 'step',
  level: 1,
  title: { en: 'Pipes and FIFOs', 'zh-TW': 'Pipe 與 FIFO' },
  summary: {
    en: 'Create a pipe, fork so the child inherits the descriptors, close the unused ends, and see why EOF depends on every write end being closed; then wire up ls | wc -l and a named FIFO.',
    'zh-TW':
      '建立 pipe、fork 使子行程繼承描述子、關閉不用的端點，並看為什麼 EOF 取決於每一個寫入端都被關閉；再接出 ls | wc -l 與具名的 FIFO。',
  },
  tags: [
    'pipe',
    'FIFO',
    'named pipe',
    'dup2',
    'file descriptor',
    'EOF',
    'SIGPIPE',
    'EPIPE',
    'O_NONBLOCK',
    'EAGAIN',
    'shell pipeline',
    'IPC',
    '管線',
  ],
  prerequisites: ['process-lifecycle'],
  references: [
    'POSIX.1-2017 — pipe(3p), write(3p), mkfifo(3p), dup2(3p); Linux man-pages — pipe(7), fifo(7)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
