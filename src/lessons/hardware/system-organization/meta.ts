import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'system-organization',
  chapter: 'hardware',
  order: 10,
  type: 'step',
  level: 1,
  title: { en: 'Computer-System Organization', 'zh-TW': '計算機系統組織' },
  summary: {
    en: 'Follow a memory load and a device read through the CPU, cache, bus, memory, device controller and its local buffer, and see why a controller with a buffer and DMA frees the CPU.',
    'zh-TW':
      '跟著一次記憶體載入與一次裝置讀取，走過 CPU、快取、匯流排、記憶體、裝置控制器與它的區域緩衝區，並看為什麼有緩衝區與 DMA 的控制器能讓 CPU 空出來。',
  },
  tags: [
    'CPU',
    'bus',
    'device controller',
    'local buffer',
    'DMA',
    'memory-mapped I/O',
    '匯流排',
    '裝置控制器',
  ],
  prerequisites: ['what-is-an-os'],
  references: [
    'Intel 64 and IA-32 Architectures Software Developer’s Manual, Vol. 3A, ch. 2 (System Architecture Overview)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 36 (I/O Devices)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
