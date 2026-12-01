import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'sockets',
  chapter: 'ipc',
  order: 40,
  type: 'step',
  level: 1,
  title: { en: 'Sockets', 'zh-TW': 'Socket' },
  summary: {
    en: 'Follow the system calls of a TCP client and server — socket, bind, listen, accept, connect, read, write, close — and see how they pair up, plus how UDP differs.',
    'zh-TW':
      '跟著 TCP 用戶端與伺服器的系統呼叫（socket、bind、listen、accept、connect、read、write、close），看它們如何配對，並看 UDP 有何不同。',
  },
  tags: [
    'TCP state',
    'TIME-WAIT',
    'backlog',
    'socket',
    'TCP',
    'UDP',
    'bind',
    'listen',
    'accept',
    'connect',
    'client-server',
    'port',
    '網路程式',
  ],
  prerequisites: ['pipes'],
  references: [
    'RFC 9293 — Transmission Control Protocol (TCP), 2022',
    'POSIX.1-2017 — socket(3p), bind(3p), listen(3p), accept(3p), connect(3p); Linux man-pages — tcp(7), udp(7); Stevens — UNIX Network Programming vol. 1',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
