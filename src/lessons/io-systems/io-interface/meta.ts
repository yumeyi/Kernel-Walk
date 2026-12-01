import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'io-interface',
  chapter: 'io-systems',
  order: 30,
  type: 'sim',
  level: 2,
  title: { en: 'Application I/O Interface', 'zh-TW': '應用程式 I/O 介面' },
  summary: {
    en: 'Explore block, character, and network device abstractions, compare blocking, non-blocking, and asynchronous I/O timelines, and see how vectored I/O saves system calls.',
    'zh-TW':
      '了解區塊、字元與網路裝置抽象層，在時間線上比較阻塞式、非阻塞式與非同步 I/O，並看向量式 I/O 如何減少系統呼叫。',
  },
  tags: [
    'I/O',
    'blocking I/O',
    'non-blocking I/O',
    'O_NONBLOCK',
    'EAGAIN',
    'asynchronous I/O',
    'io_uring',
    'vectored I/O',
    'readv',
    'writev',
    'block device',
    'character device',
    'socket',
    '應用程式 I/O 介面',
    '阻塞式 I/O',
    '非阻塞式 I/O',
    '非同步 I/O',
    '向量式 I/O',
  ],
  prerequisites: ['io-hardware', 'io-methods'],
  references: [
    'Linux manual pages: read(2), fcntl(2) O_NONBLOCK, epoll(7), aio(7), readv(2), io_uring(7)',
    'Stevens, Fenner, Rudoff — UNIX Network Programming, Vol. 1, 3rd ed., §6.2 (I/O Models)',
  ],
};

export default meta;
