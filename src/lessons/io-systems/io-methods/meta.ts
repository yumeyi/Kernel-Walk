import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'io-methods',
  chapter: 'io-systems',
  order: 20,
  type: 'sim',
  level: 2,
  title: { en: 'Polling, Interrupts and DMA', 'zh-TW': '輪詢、中斷與 DMA' },
  summary: {
    en: 'Compare CPU involvement across polling, interrupt-driven I/O, and DMA on side-by-side timelines with synchronized driver and ISR code.',
    'zh-TW':
      '在並排的時間線上比較輪詢、中斷驅動 I/O 與 DMA 的 CPU 參與度，並同步檢視驅動程式與 ISR 程式碼。',
  },
  tags: [
    'I/O',
    'polling',
    'interrupt',
    'ISR',
    'DMA',
    'programmed I/O',
    'PIO',
    'cycle stealing',
    '輪詢',
    '中斷',
    '直接記憶體存取',
    '程式化 I/O',
  ],
  prerequisites: ['io-hardware', 'interrupts'],
  references: [
    'Linux kernel documentation — Dynamic DMA mapping Guide (DMA-API-HOWTO), NAPI; liburing — io_uring_setup(2) (IORING_SETUP_IOPOLL)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 36 (I/O Devices)',
  ],
};

export default meta;
