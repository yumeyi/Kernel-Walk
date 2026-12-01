import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'distributed-file-systems',
  chapter: 'distributed-systems',
  order: 30,
  type: 'sim',
  level: 2,
  title: { en: 'Distributed File Systems: NFS and AFS', 'zh-TW': '分散式檔案系統：NFS 與 AFS' },
  summary: {
    en: 'Let two clients open, read, write and close the same file under NFS-style (stateless, time-limited caching) and AFS-style (whole-file caching with callbacks) semantics, and count the messages and stale reads.',
    'zh-TW':
      '讓兩個用戶端在 NFS 風格（無狀態、有時效的快取）與 AFS 風格（整檔快取加 callback）的語意下，對同一個檔案開啟、讀取、寫入與關閉，並計算訊息數與讀到過時資料的次數。',
  },
  tags: [
    'NFS',
    'AFS',
    'distributed file system',
    'caching',
    'callback',
    'stateless server',
    'session semantics',
    'close-to-open',
    '分散式檔案系統',
    '快取一致性',
  ],
  prerequisites: ['network-vs-distributed-os', 'consistency-semantics'],
  references: [
    'Sandberg et al. — Design and Implementation of the Sun Network File System (1985); Howard et al. — Scale and Performance in a Distributed File System (ACM TOCS, 1988); RFC 1813 (NFS v3)',
  ],
};

export default meta;
