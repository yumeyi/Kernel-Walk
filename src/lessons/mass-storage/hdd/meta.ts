import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'hdd',
  chapter: 'mass-storage',
  order: 10,
  type: 'calc',
  level: 1,
  title: { en: 'Hard Disk Structure and Access Time', 'zh-TW': '硬碟結構與存取時間' },
  summary: {
    en: 'Platters, tracks, sectors and cylinders, and why a random read costs milliseconds: access time = seek + rotational latency + transfer. See how request size and access pattern decide the throughput you get.',
    'zh-TW':
      '碟片、磁軌、磁區與磁柱，以及為什麼一次隨機讀取要花上毫秒：存取時間 = seek + 旋轉延遲 + 傳輸。看請求大小與存取模式如何決定你能得到的吞吐量。',
  },
  tags: [
    'hard disk',
    'seek time',
    'rotational latency',
    'transfer rate',
    'sector',
    'track',
    'cylinder',
    '硬碟',
    '尋軌時間', // term-ok: Chinese tag kept as a search keyword
    '旋轉延遲',
  ],
  prerequisites: ['storage-hierarchy'],
  references: [
    'Ruemmler, Wilkes — An Introduction to Disk Drive Modeling, IEEE Computer 27(3), 1994',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 37 (Hard Disk Drives)',
  ],
};

export default meta;
