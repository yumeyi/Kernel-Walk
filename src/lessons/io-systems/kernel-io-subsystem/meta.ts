import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'kernel-io-subsystem',
  chapter: 'io-systems',
  order: 40,
  type: 'sim',
  level: 2,
  title: { en: 'Kernel I/O Subsystem', 'zh-TW': '核心 I/O 子系統' },
  summary: {
    en: 'Explore how the kernel boosts throughput and isolates failures through single and double buffering, caching, spooling and retry/error handling, and where I/O scheduling fits in.',
    'zh-TW':
      '探索作業系統核心如何透過單重與雙重緩衝、快取、spooling（多工緩衝）與重試／錯誤處理提升效能並隔離故障，以及 I/O 排程扮演的角色。',
  },
  tags: [
    'I/O',
    'kernel I/O subsystem',
    'I/O scheduling',
    'buffering',
    'single buffering',
    'double buffering',
    'caching',
    'spooling',
    'error handling',
    'EIO',
    '核心 I/O 子系統',
    '緩衝',
    '雙重緩衝',
    '快取',
    '多工緩衝', // term-ok: zh search alias
    '錯誤處理',
  ],
  prerequisites: ['io-interface', 'disk-scheduling'],
  references: [
    'Linux kernel documentation — Block layer (blk-mq), Page Cache, SCSI error handling (scsi_eh) and sense codes',
    'OpenPrinting — CUPS documentation (print spooler)',
    'Stallings — Operating Systems: Internals and Design Principles, 9th ed., §11.4 (I/O Buffering)',
  ],
};

export default meta;
