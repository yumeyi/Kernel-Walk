import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'os-case-studies',
  chapter: 'os-structure',
  order: 30,
  type: 'explorer',
  level: 1,
  title: {
    en: 'Case Studies: Linux, Windows, macOS and Android',
    'zh-TW': '實例：Linux、Windows、macOS 與 Android',
  },
  summary: {
    en: 'Compare the layered architectures of four real operating systems — what runs in the kernel, what runs outside it, and where the application interface sits.',
    'zh-TW':
      '比較四個真實作業系統的分層架構：什麼東西在核心中執行、什麼在核心之外，以及應用程式介面在哪裡。',
  },
  tags: [
    'Linux',
    'Windows NT',
    'macOS',
    'XNU',
    'Android',
    'ART',
    'Binder',
    'HAL',
    'architecture',
    '作業系統實例',
  ],
  prerequisites: ['kernel-architectures'],
  references: [
    'Yosifovich, Ionescu, Russinovich, Solomon — Windows Internals, 7th ed., Part 1; Singh — Mac OS X Internals; Android Open Source Project — Android architecture overview',
  ],
};

export default meta;
