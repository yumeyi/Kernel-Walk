import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'io-request-lifecycle',
  chapter: 'io-systems',
  order: 50,
  type: 'step',
  level: 2,
  title: { en: 'Life Cycle of an I/O Request', 'zh-TW': 'I/O 請求的生命週期' },
  summary: {
    en: 'Trace a blocking read() step-by-step across user space, the kernel I/O subsystem and page cache, the device driver, DMA hardware, IRQ handling, and process wakeup.',
    'zh-TW':
      '逐步追蹤一次阻塞式 read() 如何跨越使用者空間、核心 I/O 子系統與 page cache、裝置驅動程式、DMA 硬體、IRQ 中斷與喚醒行程。',
  },
  tags: [
    'I/O',
    'read()',
    'system call',
    'page cache',
    'device driver',
    'DMA',
    'IRQ',
    'ISR',
    'wait queue',
    'context switch',
    'EIO',
    'I/O 請求',
    '系統呼叫',
    '分頁快取', // term-ok: Chinese tag kept as a search keyword
    '裝置驅動程式',
    '等待佇列',
    '內容切換', // term-ok: Chinese tag kept as a search keyword
  ],
  prerequisites: ['kernel-io-subsystem', 'interrupts'],
  references: [
    'Linux kernel documentation — filesystems/vfs.rst (Overview of the Linux Virtual File System), block/blk-mq.rst, core-api/dma-api.rst',
    'Love — Linux Kernel Development, 3rd ed., ch. 7 (Interrupts and Interrupt Handlers) and ch. 14 (The Block I/O Layer)',
  ],
};

export default meta;
