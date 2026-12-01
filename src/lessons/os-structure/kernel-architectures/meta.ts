import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'kernel-architectures',
  chapter: 'os-structure',
  order: 10,
  type: 'sim',
  level: 2,
  title: { en: 'Kernel Architectures Compared', 'zh-TW': '核心架構比較' },
  summary: {
    en: 'Send the same read() request through a monolithic, layered, microkernel, modular and hybrid kernel and count the mode switches, address-space switches, messages and function calls each design needs.',
    'zh-TW':
      '讓同一個 read() 要求經過單體式、分層式、微核心、模組化與混合式核心，計算各種設計所需的模式切換、位址空間切換、訊息與函式呼叫次數。',
  },
  tags: [
    'monolithic kernel',
    'microkernel',
    'layered',
    'modular',
    'hybrid kernel',
    'IPC',
    'mode switch',
    '核心架構',
    '微核心',
  ],
  prerequisites: ['system-call-path', 'what-is-an-os'],
  references: [
    'Liedtke — On μ-Kernel Construction, SOSP 1995; Tanenbaum — Modern Operating Systems, ch. 1 (Structure)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
