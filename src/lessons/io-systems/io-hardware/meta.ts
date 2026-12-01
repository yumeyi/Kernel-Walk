import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'io-hardware',
  chapter: 'io-systems',
  order: 10,
  type: 'explorer',
  level: 1,
  title: { en: 'I/O Hardware', 'zh-TW': 'I/O 硬體' },
  summary: {
    en: 'Click through the path from CPU to device — bus, controller, status/control/data registers — and compare port-mapped with memory-mapped I/O.',
    'zh-TW':
      '點選從 CPU 到裝置的路徑：匯流排、控制器、狀態／控制／資料暫存器，並比較埠映射與記憶體映射 I/O。',
  },
  tags: [
    'I/O',
    'bus',
    'controller',
    'device registers',
    'port-mapped I/O',
    'memory-mapped I/O',
    'MMIO',
    'PCIe',
    'I/O 硬體',
    '控制器',
    '匯流排',
    '裝置暫存器',
  ],
  prerequisites: ['interrupts'],
  references: [
    'Intel 64 and IA-32 Architectures Software Developer’s Manual, Vol. 1, ch. 19 (Input/Output: IN/OUT, I/O address space); PCI Express Base Specification (BARs); Linux kernel documentation — Bus-Independent Device Accesses (ioremap, readl/writel)',
  ],
};

export default meta;
