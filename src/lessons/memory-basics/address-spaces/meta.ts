import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'address-spaces',
  chapter: 'memory-basics',
  order: 10,
  type: 'sim',
  level: 1,
  title: { en: 'Address Spaces and the MMU', 'zh-TW': '位址空間與 MMU' },
  summary: {
    en: 'Every CPU address is logical; the memory-management unit turns it into a physical one with a relocation (base) register and checks it against a limit register. Step through accesses, a stray pointer and a process move.',
    'zh-TW':
      'CPU 產生的每個位址都是邏輯位址；記憶體管理單元用重定位（base）暫存器把它轉成實體位址，並用界限（limit）暫存器檢查。逐步觀察一般存取、亂跳的指標與行程搬移。',
  },
  tags: [
    'logical address',
    'physical address',
    'MMU',
    'base register',
    'limit register',
    'relocation',
    'protection',
    '邏輯位址',
    '實體位址',
    '記憶體保護',
  ],
  prerequisites: ['dual-mode'],
  references: [
    'Denning — Virtual Memory, ACM Computing Surveys 2(3), 1970',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 15 (Mechanism: Address Translation)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
