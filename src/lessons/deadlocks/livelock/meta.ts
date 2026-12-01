import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'livelock',
  chapter: 'deadlocks',
  order: 60,
  type: 'sim',
  level: 1,
  title: { en: 'Livelock', 'zh-TW': '活結（Livelock）' },
  summary: {
    en: 'Two threads politely back off from each other forever: see the lock-step timeline, then break the symmetry with random back-off.',
    'zh-TW': '兩個執行緒永遠彬彬有禮地互相退避：看步調一致的時間線，再用隨機退避打破對稱。',
  },
  tags: ['livelock', 'trylock', 'backoff', 'randomized backoff', 'symmetry', '活結', '退避'],
  prerequisites: ['deadlock-conditions'],
  references: [
    'Metcalfe, Boggs — Ethernet: Distributed Packet Switching for Local Computer Networks (1976): exponential back-off',
  ],
};

export default meta;
