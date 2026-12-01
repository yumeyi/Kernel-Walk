import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'message-passing',
  chapter: 'ipc',
  order: 20,
  type: 'sim',
  level: 2,
  title: { en: 'Message Passing', 'zh-TW': '訊息傳遞' },
  summary: {
    en: 'Choose direct or indirect (mailbox) addressing, blocking or non-blocking send and receive, and zero, bounded or unbounded capacity, and see exactly when the sender and the receiver block.',
    'zh-TW':
      '選擇直接或間接（信箱）定址、阻塞或非阻塞的 send 與 receive，以及零、有限或無限的容量，看寄送者與接收者究竟何時阻塞。',
  },
  tags: [
    'message passing',
    'send',
    'receive',
    'blocking',
    'non-blocking',
    'rendezvous',
    'mailbox',
    'buffering',
    'IPC',
    '訊息傳遞',
  ],
  prerequisites: ['shared-memory'],
  references: [
    'Hoare — Communicating Sequential Processes, CACM 21(8), 1978 (rendezvous); POSIX.1-2017 — mq_send(3p), mq_receive(3p)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
